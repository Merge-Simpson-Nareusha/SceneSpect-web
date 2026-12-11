import { useCallback, useEffect, useRef, useState } from 'react'
import { getApiErrorMessage, getApiErrorStatus, getSessionSignal } from '../services/api'
import {
  getProjectAnalysis,
  getProjectAnalysisJob,
  getProjectAnalysisJobResult,
  saveProjectAnalysis,
  startProjectAnalysis,
  type ProjectAnalysis,
} from '../services/projectAnalysis'

type Phase = 'loading' | 'idle' | 'submitting' | 'queued' | 'running' | 'saving' | 'done' | 'failed'

type AnalysisState = {
  phase: Phase
  analysis?: ProjectAnalysis
  error?: string
  retry?: 'job' | 'load'
}

type PendingJob = { id: string; previousResultId: string | null }

function readPendingJob(key: string): PendingJob | null {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (
      value &&
      typeof value === 'object' &&
      'id' in value &&
      typeof value.id === 'string' &&
      /^[0-9a-f]{32}$/.test(value.id) &&
      'previousResultId' in value &&
      (value.previousResultId === null || typeof value.previousResultId === 'string')
    ) {
      return { id: value.id, previousResultId: value.previousResultId }
    }
  } catch {
    // Storage can be disabled. Polling can still continue while the panel is mounted.
  }
  return null
}

function writePendingJob(key: string, job: PendingJob | null) {
  try {
    if (job) sessionStorage.setItem(key, JSON.stringify(job))
    else sessionStorage.removeItem(key)
  } catch {
    // The active job is also held in memory.
  }
}

function waitForPoll(signal: AbortSignal) {
  signal.throwIfAborted()
  return new Promise<void>((resolve, reject) => {
    const abort = () => {
      window.clearTimeout(timer)
      reject(signal.reason)
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, 5_000)
    signal.addEventListener('abort', abort, { once: true })
  })
}

function analysisErrorMessage(reason: unknown, status: number | undefined) {
  if (status === 413) return '영상이 분석 서버의 크기 또는 길이 제한을 초과했습니다.'
  if (status === 409) return '분석 결과가 아직 준비되지 않았습니다. 잠시 후 다시 확인해 주세요.'
  if (status === 504 || (reason instanceof DOMException && reason.name === 'TimeoutError')) {
    return '분석 서버 응답이 지연되고 있습니다. 잠시 후 다시 확인해 주세요.'
  }
  return getApiErrorMessage(reason, 'AI 분석을 완료하지 못했습니다.')
}

export function useProjectAnalysis(
  projectId: string,
  versionId: string,
  userId: string | undefined,
  canEdit: boolean,
) {
  const storageKey = userId ? `scenespect.fusion.${userId}.${projectId}.${versionId}` : undefined
  const controllerRef = useRef<AbortController | null>(null)
  const jobRef = useRef<PendingJob | null>(null)
  const [state, setState] = useState<AnalysisState>({ phase: 'loading' })

  const run = useCallback(
    async (mode: 'load' | 'start', previousResultId: string | null = null) => {
      if (controllerRef.current || (mode === 'start' && !canEdit)) return
      const controller = new AbortController()
      const signal = AbortSignal.any([controller.signal, getSessionSignal()])
      controllerRef.current = controller
      let pendingJob = canEdit
        ? (jobRef.current ?? (storageKey ? readPendingJob(storageKey) : null))
        : null

      const rememberJob = (job: PendingJob | null) => {
        pendingJob = job
        jobRef.current = job
        if (storageKey) writePendingJob(storageKey, job)
      }
      const setPhase = (phase: Phase) => {
        signal.throwIfAborted()
        setState((previous) => ({ phase, analysis: previous.analysis }))
      }

      try {
        if (mode === 'start') {
          setPhase('submitting')
          const { job } = await startProjectAnalysis(projectId, versionId, signal)
          signal.throwIfAborted()
          rememberJob({ id: job.analysisId, previousResultId })
        } else {
          setPhase('loading')
          const response = await getProjectAnalysis(projectId, versionId, signal).catch(
            (reason: unknown) => {
              if (getApiErrorStatus(reason) === 404) return null
              throw reason
            },
          )
          signal.throwIfAborted()
          const analysis = response?.analysis
          // A saved result with a new ID also covers a lost save response.
          if (analysis && pendingJob && pendingJob.previousResultId !== analysis.id) {
            rememberJob(null)
          }
          setState({ phase: pendingJob ? 'queued' : analysis ? 'done' : 'idle', analysis })
        }
        if (!pendingJob) return

        const jobId = pendingJob.id
        let { job } = await getProjectAnalysisJob(projectId, versionId, jobId, signal)
        while (job.status === 'queued' || job.status === 'running') {
          setPhase(job.status)
          await waitForPoll(signal)
          job = (await getProjectAnalysisJob(projectId, versionId, jobId, signal)).job
        }
        signal.throwIfAborted()
        if (job.status === 'failed') {
          rememberJob(null)
          setPhase('failed')
          return
        }

        setPhase('saving')
        const result = await getProjectAnalysisJobResult(projectId, versionId, jobId, signal)
        const { analysis } = await saveProjectAnalysis(
          projectId,
          versionId,
          result.analysis,
          signal,
        )
        signal.throwIfAborted()
        rememberJob(null)
        setState({ phase: 'done', analysis })
      } catch (reason) {
        if (signal.aborted) return
        const status = getApiErrorStatus(reason)
        if (pendingJob && status === 404) rememberJob(null)
        setState((previous) => ({
          phase: 'failed',
          analysis: previous.analysis,
          error: analysisErrorMessage(reason, status),
          retry: pendingJob ? 'job' : mode === 'load' && status !== 404 ? 'load' : undefined,
        }))
      } finally {
        if (controllerRef.current === controller) controllerRef.current = null
      }
    },
    [canEdit, projectId, storageKey, versionId],
  )

  useEffect(() => {
    void run('load')
    return () => {
      controllerRef.current?.abort()
      controllerRef.current = null
    }
  }, [run])

  return { state, run }
}
