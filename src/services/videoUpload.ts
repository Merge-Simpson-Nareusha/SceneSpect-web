import { apiRequest, getApiErrorStatus, getSessionSignal } from './api'

type VideoUploadSession = {
  uploadId: string
  fileName: string
  sizeBytes: number
  chunkSizeBytes: number
  chunkCount: number
  missingChunks: number[]
  expiresAt: string
}

type UploadedVideo = {
  url: string
  fileName: string
  sizeBytes: number
  contentType: string
}

type VideoUploadTarget =
  | { teamId: string; projectId?: never }
  | { projectId: string; teamId?: never }

export type VideoUploadOptions = VideoUploadTarget & {
  signal?: AbortSignal
  onProgress?: (confirmedBytes: number) => void
  resume?: { uploadId?: string }
}

const uploadPath = '/api/v1/media/videos/uploads'
const maxRetries = 3
const concurrentChunks = 10
const statusTimeout = 30_000
const transferTimeout = 600_000

function isTemporaryFailure(error: unknown) {
  const status = getApiErrorStatus(error)
  return (
    (error instanceof DOMException && error.name === 'TimeoutError') ||
    status === 0 ||
    status === 408 ||
    (status !== undefined && status >= 500)
  )
}

function waitForRetry(attempt: number, signal?: AbortSignal) {
  signal?.throwIfAborted()
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(
      () => {
        signal?.removeEventListener('abort', abort)
        resolve()
      },
      500 * 2 ** attempt,
    )
    const abort = () => {
      clearTimeout(timer)
      reject(signal?.reason)
    }
    signal?.addEventListener('abort', abort, { once: true })
  })
}

export async function uploadProjectVideo(
  file: File,
  { teamId, projectId, signal, onProgress, resume }: VideoUploadOptions,
) {
  const authSession = getSessionSignal()
  const request = <T>(
    path: string,
    options: Parameters<typeof apiRequest>[1],
    timeout = statusTimeout,
  ) => {
    const deadline = AbortSignal.timeout(timeout)
    const signals = [deadline]
    if (signal) signals.push(signal)
    if (options?.signal) signals.push(options.signal)
    return apiRequest<T>(path, {
      ...options,
      sameOrigin: true,
      signal: AbortSignal.any(signals),
    })
  }
  const expiredError = new Error(
    '영상 업로드 세션이 만료되었거나 사라졌습니다. 처음부터 다시 시작해 주세요.',
  )
  const incompleteError = new Error(
    '영상 업로드를 완료하지 못했습니다. 처음부터 다시 시작해 주세요.',
  )
  let sessionPath = resume?.uploadId
    ? `${uploadPath}/${encodeURIComponent(resume.uploadId)}`
    : undefined

  try {
    let session: VideoUploadSession | undefined
    if (resume?.uploadId) {
      try {
        session = await request<VideoUploadSession>(
          `${uploadPath}/${encodeURIComponent(resume.uploadId)}`,
          { cache: 'no-store' },
        )
      } catch (error) {
        if (![404, 410].includes(getApiErrorStatus(error) ?? 0)) throw error
        delete resume.uploadId
      }
    }
    session ??= await request<VideoUploadSession>(uploadPath, {
      method: 'POST',
      body: { fileName: file.name, sizeBytes: file.size, teamId, projectId },
    })
    if (resume) resume.uploadId = session.uploadId
    sessionPath = `${uploadPath}/${encodeURIComponent(session.uploadId)}`
    const path = sessionPath
    const { chunkSizeBytes } = session
    let expiresAt = Date.parse(session.expiresAt)
    let missing = new Set<number>()
    let confirmedBytes = 0
    const chunkLength = (index: number) =>
      Math.min(chunkSizeBytes, file.size - index * chunkSizeBytes)
    const updateProgress = (missingChunks: number[]) => {
      missing = new Set(missingChunks)
      confirmedBytes = file.size
      for (const index of missing) confirmedBytes -= chunkLength(index)
      onProgress?.(confirmedBytes)
    }
    const refreshStatus = async () => {
      for (let attempt = 0; ; attempt++) {
        signal?.throwIfAborted()
        try {
          const status = await request<VideoUploadSession>(path, { cache: 'no-store' })
          expiresAt = Date.parse(status.expiresAt)
          if (Date.now() >= expiresAt) throw expiredError
          updateProgress(status.missingChunks)
          return
        } catch (error) {
          signal?.throwIfAborted()
          if (attempt >= maxRetries || !isTemporaryFailure(error)) throw error
          await waitForRetry(attempt, signal)
        }
      }
    }

    const checkExpiry = async () => {
      signal?.throwIfAborted()
      // Each confirmed chunk extends the server's idle expiry.
      if (Date.now() >= expiresAt) await refreshStatus()
    }

    const sendChunks = async (indexes: number[]) => {
      const batch = new AbortController()
      try {
        return await Promise.all(
          indexes.map(async (index) => {
            const start = index * chunkSizeBytes
            const length = chunkLength(index)
            try {
              await request<void>(
                path + '/chunks/' + index,
                {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/octet-stream' },
                  body: file.slice(start, start + length),
                  signal: batch.signal,
                },
                transferTimeout,
              )
            } catch (error) {
              signal?.throwIfAborted()
              if (!isTemporaryFailure(error) && getApiErrorStatus(error) !== 409) throw error
              return { index, error }
            }
            batch.signal.throwIfAborted()
            if (missing.delete(index)) {
              confirmedBytes += length
              onProgress?.(confirmedBytes)
            }
            return null
          }),
        )
      } catch (error) {
        batch.abort()
        throw error
      }
    }

    updateProgress(session.missingChunks)
    const chunkRetries = new Map<number, number>()
    for (let conflicts = 0; ; conflicts++) {
      while (missing.size) {
        await checkExpiry()
        const indexes = [...missing].slice(0, concurrentChunks)
        if (!indexes.length) break
        const failures = (await sendChunks(indexes)).filter((failure) => failure !== null)
        if (!failures.length) continue

        // Wait for the batch so a status response cannot overwrite concurrent progress.
        await refreshStatus()
        let backoff = -1
        for (const { index, error } of failures) {
          if (!missing.has(index)) continue
          const retries = chunkRetries.get(index) ?? 0
          if (retries >= maxRetries) {
            if (getApiErrorStatus(error) === 409) throw incompleteError
            throw error
          }
          chunkRetries.set(index, retries + 1)
          backoff = Math.max(backoff, retries)
        }
        if (backoff >= 0) await waitForRetry(backoff, signal)
      }

      try {
        const uploaded = await request<UploadedVideo>(
          `${path}/complete`,
          { method: 'POST' },
          transferTimeout,
        )
        signal?.throwIfAborted()
        if (resume) delete resume.uploadId
        return uploaded
      } catch (error) {
        signal?.throwIfAborted()
        if (getApiErrorStatus(error) !== 409) throw error
        if (conflicts >= maxRetries) {
          throw incompleteError
        }
        await refreshStatus()
      }
    }
  } catch (error) {
    if (signal?.aborted && !authSession.aborted && sessionPath) {
      // The upload signal is already aborted. Give DELETE its own deadline.
      await apiRequest<void>(sessionPath, {
        method: 'DELETE',
        sameOrigin: true,
        signal: AbortSignal.timeout(statusTimeout),
      }).catch(() => {
        // If the connection is still offline, the server expires the session.
      })
    }
    signal?.throwIfAborted()
    if (sessionPath && [404, 410].includes(getApiErrorStatus(error) ?? 0)) throw expiredError
    throw error
  }
}
