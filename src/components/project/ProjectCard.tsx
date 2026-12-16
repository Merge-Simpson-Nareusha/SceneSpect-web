import { useEffect, useRef, useState } from 'react'
import workArrow from '../../assets/icons/project/work-arrow.svg'
import { Skeleton } from '../feedback'
import { projectStatusLabels, type ProjectStatus } from './projectStatuses'
import styles from './ProjectCard.module.css'

export type ProjectCardPreviewState = 'hover' | 'actionHover'

export type ProjectCardProps = {
  name: string
  description: string
  status?: ProjectStatus
  updatedLabel: string
  coverSrc?: string
  videoSrc?: string
  onOpen: () => void
  className?: string
  previewState?: ProjectCardPreviewState
}

const cardLayout =
  'flex h-[240px] w-[427px] max-w-full flex-col justify-between overflow-hidden rounded-[12px] px-[18px] py-[34px]'

export function ProjectCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className={`${cardLayout} bg-[var(--theme-raised,#f1f5f9)] ring-1 ring-[var(--theme-border,#e2e8f0)] ring-inset`}
    >
      <div className="space-y-[8px]">
        <Skeleton className="h-[38px] w-3/5" />
        <Skeleton className="h-4 w-4/5" />
      </div>
      <div className="flex items-center gap-[10px]">
        <Skeleton className="h-[22px] w-14" />
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="ml-auto h-3.5 w-16" />
      </div>
    </div>
  )
}

function ProjectVideoThumbnail({ src }: { src: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [capturedSrc, setCapturedSrc] = useState<string>()

  const captureFirstFrame = (video: HTMLVideoElement) => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context || !video.videoWidth || !video.videoHeight) return

    const scale = Math.min(1, 854 / Math.max(video.videoWidth, video.videoHeight))
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale))
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale))
    // Keep the decoded frame on the canvas after releasing the video.
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    setCapturedSrc(src)
  }

  return (
    <>
      <canvas ref={canvasRef} className="absolute inset-0 size-full object-cover" />
      {capturedSrc !== src && (
        <video
          key={src}
          src={src}
          muted
          playsInline
          preload="auto"
          className="sr-only"
          onLoadedData={(event) => captureFirstFrame(event.currentTarget)}
        />
      )}
    </>
  )
}

export default function ProjectCard({
  name,
  description,
  status,
  updatedLabel,
  coverSrc,
  videoSrc,
  onOpen,
  className = '',
  previewState,
}: ProjectCardProps) {
  const cardRef = useRef<HTMLElement>(null)
  const [videoVisible, setVideoVisible] = useState(false)

  useEffect(() => {
    if (coverSrc || !videoSrc || !cardRef.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVideoVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '200px' },
    )
    observer.observe(cardRef.current)
    return () => observer.disconnect()
  }, [coverSrc, videoSrc])

  return (
    <article
      ref={cardRef}
      data-tutorial="project-card"
      data-preview-state={previewState}
      className={`${styles.card} ${cardLayout} relative isolate bg-gradient-to-br from-[#3867c8] via-[#254c9a] to-[#172e60] leading-[normal] text-white focus-within:ring-2 focus-within:ring-[var(--theme-focus,#2962ff)] focus-within:ring-inset ${className}`}
    >
      <button
        type="button"
        aria-label={`${name} 프로젝트 열기`}
        onClick={onOpen}
        className="absolute inset-0 cursor-pointer rounded-[12px] focus-visible:outline-none"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {coverSrc && (
          <img
            key={coverSrc}
            src={coverSrc}
            alt=""
            loading="lazy"
            decoding="async"
            onError={(event) => {
              event.currentTarget.hidden = true
            }}
            className="absolute inset-0 size-full object-cover"
          />
        )}
        {!coverSrc && videoSrc && videoVisible && (
          <ProjectVideoThumbnail src={videoSrc} />
        )}
        <div className={`${styles.shade} absolute inset-0 ${coverSrc ? '' : styles.noCover}`} />
      </div>
      <div className="pointer-events-none min-w-0 space-y-[8px]">
        <h3 className="truncate text-[32px] font-bold" title={name}>
          {name}
        </h3>
        <p className={`${styles.description} truncate text-[14px] font-medium`} title={description}>
          {description}
        </p>
      </div>
      <div className="pointer-events-none flex items-center justify-between gap-[8px]">
        <div className="flex min-w-0 items-center gap-[10px] text-[14px] font-semibold">
          {status && (
            <span
              className={`inline-flex shrink-0 items-center gap-[5px] rounded-[4px] px-[7px] py-[4px] text-[12px] shadow-[0_1px_5px_rgb(0_0_0/30%)] ${status === 'paused' ? 'bg-[#ef4444] text-white' : status === 'completed' ? 'bg-[#2563eb] text-white' : 'bg-[var(--theme-surface,#fff)] text-[var(--theme-link,#2563eb)]'}`}
            >
              <span aria-hidden="true" className="size-[6px] rounded-full bg-current" />
              {projectStatusLabels[status]}
            </span>
          )}
          <span className="truncate" title={updatedLabel}>
            {updatedLabel}
          </span>
        </div>
        <span
          aria-hidden="true"
          className={`${styles.action} flex shrink-0 items-center gap-[4px] text-[14px] font-bold tracking-[-0.56px] whitespace-nowrap text-[#f1f5f9]`}
        >
          작업하기
          <img src={workArrow} alt="" className="w-[14px] max-w-none shrink-0 -scale-y-100 rotate-180" />
        </span>
      </div>
    </article>
  )
}
