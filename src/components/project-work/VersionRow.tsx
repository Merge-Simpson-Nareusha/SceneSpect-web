import type { ReactNode } from 'react'
import versionLayers from '../../assets/icons/project-work/version-layers.svg'
import { commonStyles } from '../common/styles'

export type VersionRowProps = {
  title: string
  detail: string
  isCurrent: boolean
  onSelect?: () => void
  action?: ReactNode
  className?: string
}

export default function VersionRow({
  title,
  detail,
  isCurrent,
  onSelect,
  action,
  className = '',
}: VersionRowProps) {
  const layout = `flex min-h-[94px] w-[402px] max-w-full items-center gap-[13px] rounded-[9px] border px-[16px] py-[12px] text-left ${isCurrent ? 'border-[var(--theme-selected-border,#bfdbfe)] bg-[var(--theme-selected,#f5f9ff)]' : 'border-[var(--theme-border,#e3e6eb)] bg-[var(--theme-surface,#fff)]'} ${className}`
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
      ) : (
        action
      )}
    </>
  )

  return onSelect && !action ? (
    <button
      type="button"
      onClick={onSelect}
      aria-current={isCurrent ? 'true' : undefined}
      className={`${layout} cursor-pointer hover:border-[var(--theme-selected-border,#b9c9e7)] ${commonStyles.focus}`}
    >
      {content}
    </button>
  ) : (
    <div aria-current={isCurrent ? 'true' : undefined} className={layout}>
      {content}
    </div>
  )
}
