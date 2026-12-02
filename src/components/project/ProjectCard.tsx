import { useEffect, useRef, useState } from 'react'
import workArrow from '../../assets/icons/project/work-arrow.svg'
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
  const [videoReady, setVideoReady] = useState(false)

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
      data-preview-state={previewState}
      className={`${styles.card} relative isolate flex h-[240px] w-[427px] max-w-full flex-col justify-between overflow-hidden rounded-[12px] bg-gradient-to-br from-[#3867c8] via-[#254c9a] to-[#172e60] px-[18px] py-[34px] leading-[normal] text-white focus-within:ring-2 focus-within:ring-[#2962ff] focus-within:ring-inset ${className}`}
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
            onError={(event) => {
              event.currentTarget.hidden = true
            }}
            className="absolute inset-0 size-full object-cover"
          />
        )}
        {!coverSrc && videoSrc && videoVisible && (
          <video
            key={videoSrc}
            src={videoSrc}
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            onLoadedMetadata={(event) => {
              const video = event.currentTarget
              if (video.duration > 0.1) video.currentTime = 0.1
            }}
            onLoadedData={() => setVideoReady(true)}
            className={`absolute inset-0 size-full object-cover transition-opacity duration-200 ${videoReady ? 'opacity-100' : 'opacity-0'}`}
          />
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
              className={`inline-flex shrink-0 items-center gap-[5px] rounded-[4px] px-[7px] py-[4px] text-[12px] shadow-[0_1px_5px_rgb(0_0_0/30%)] ${status === 'paused' ? 'bg-[#ef4444] text-white' : status === 'completed' ? 'bg-[#2563eb] text-white' : 'bg-white text-[#2563eb]'}`}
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
          <img src={workArrow} alt="" className="max-w-none -scale-y-100 rotate-180" />
        </span>
      </div>
    </article>
  )
}
