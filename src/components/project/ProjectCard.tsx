import workArrow from '../../assets/icons/project/work-arrow.svg'
import styles from './ProjectCard.module.css'

export type ProjectCardPreviewState = 'hover' | 'actionHover'

export type ProjectCardProps = {
  name: string
  description: string
  updatedLabel: string
  coverSrc?: string
  onOpen: () => void
  className?: string
  previewState?: ProjectCardPreviewState
}

export default function ProjectCard({
  name,
  description,
  updatedLabel,
  coverSrc,
  onOpen,
  className = '',
  previewState,
}: ProjectCardProps) {
  return (
    <article
      data-preview-state={previewState}
      className={`${styles.card} relative isolate flex h-[240px] w-[427px] max-w-full flex-col justify-between overflow-hidden rounded-[12px] bg-[#1c2538] px-[18px] py-[34px] leading-[normal] text-white focus-within:ring-2 focus-within:ring-[#2962ff] focus-within:ring-inset ${className}`}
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
        <div className={`${styles.shade} absolute inset-0`} />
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
        <span className="truncate px-[4px] text-[14px] font-semibold" title={updatedLabel}>
          {updatedLabel}
        </span>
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
