import versionLayers from '../../assets/icons/project-work/version-layers.svg'
import { commonStyles } from '../common/styles'

export type VersionRowProps = {
  title: string
  detail: string
  isCurrent: boolean
  isSelected?: boolean
  disabled?: boolean
  onSelect?: () => void
  className?: string
}

export default function VersionRow({
  title,
  detail,
  isCurrent,
  isSelected = isCurrent,
  disabled,
  onSelect,
  className = '',
}: VersionRowProps) {
  const layout = `flex min-h-[94px] w-[402px] max-w-full items-center gap-[13px] rounded-[9px] border px-[16px] py-[12px] text-left ${isSelected ? 'border-[var(--theme-selected-border,#bfdbfe)] bg-[var(--theme-selected,#f5f9ff)]' : 'border-[var(--theme-border,#e3e6eb)] bg-[var(--theme-surface,#fff)]'} ${className}`
  const content = (
    <>
      <span className="flex size-[46px] shrink-0 items-center justify-center rounded-[8px] bg-[var(--theme-selected,#eff5ff)]">
        <img src={versionLayers} alt="" className="theme-accent-icon" width="22" height="22" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[7px] leading-[normal]">
        <span className="truncate text-[15px] font-semibold text-[var(--theme-text,#16181d)]" title={title}>
          {title}
        </span>
        <span className="truncate text-[12px] text-[var(--theme-muted,#6b7280)]" title={detail}>
          {detail}
        </span>
      </span>
      {isCurrent ? (
        <span className="shrink-0 rounded-full bg-[#2563eb] px-2.5 py-1 text-[12px] font-semibold text-white">
          현재 버전
        </span>
      ) : isSelected ? (
        <span className="shrink-0 rounded-full bg-[var(--theme-selected,#eff5ff)] px-2.5 py-1 text-[12px] font-semibold text-[var(--theme-link,#2563eb)]">
          보는 중
        </span>
      ) : null}
    </>
  )

  return onSelect ? (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-current={isSelected ? 'true' : undefined}
      className={`${layout} enabled:cursor-pointer enabled:hover:border-[var(--theme-selected-border,#b9c9e7)] disabled:opacity-60 ${commonStyles.focus}`}
    >
      {content}
    </button>
  ) : (
    <div aria-current={isSelected ? 'true' : undefined} className={layout}>
      {content}
    </div>
  )
}
