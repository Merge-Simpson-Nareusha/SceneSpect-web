import { useEffect, useState } from 'react'
import { getApiErrorMessage } from '../../services/api'
import { getProjectVersion, resolveProjectMediaUrl } from '../../services/projects'

export default function VersionPreview({
  id,
  projectId,
  versionId,
  title,
}: {
  id: string
  projectId: string
  versionId: string
  title: string
}) {
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    getProjectVersion(projectId, versionId, signal)
      .then(({ version }) => {
        if (!signal.aborted) setVideoUrl(resolveProjectMediaUrl(version.videoUrl))
      })
      .catch((reason: unknown) => {
        if (!signal.aborted)
          setError(getApiErrorMessage(reason, '이전 버전을 불러오지 못했습니다.'))
      })
    return () => controller.abort()
  }, [projectId, versionId])

  return (
    <div
      id={id}
      className="mt-2 space-y-2 rounded-[9px] border border-[var(--theme-border,#e3e6eb)] p-3"
    >
      {error ? (
        <p role="alert" className="text-[13px] text-[var(--theme-danger,#e64c50)]">
          {error}
        </p>
      ) : videoUrl ? (
        <video
          aria-label={`${title} 미리보기`}
          src={videoUrl}
          controls
          playsInline
          preload="metadata"
          onError={() =>
            setError('이전 버전 영상을 재생할 수 없습니다. 미리보기를 닫고 다시 열어 주세요.')
          }
          className="aspect-video w-full rounded-[6px] bg-black"
        />
      ) : (
        <p role="status" className="text-[13px] text-[var(--theme-muted,#6b7280)]">
          이전 버전을 불러오는 중입니다…
        </p>
      )}
    </div>
  )
}
