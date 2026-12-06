import { commonStyles } from '../common/styles'
import { Link } from 'react-router'

type SettingsItemAction =
  | { href?: string; onAction?: never; status?: never }
  | { href?: never; onAction?: () => void; status?: never }
  | { href?: never; onAction?: never; status: true }

export type SettingsItemProps = SettingsItemAction & {
  title: string
  description: string
  actionLabel: string
  className?: string
}

export default function SettingsItem({
  title,
  description,
  actionLabel,
  onAction,
  href,
  status,
  className = '',
}: SettingsItemProps) {
  const actionClasses = `shrink-0 rounded-sm text-[14px] font-medium text-[var(--theme-link,#2864e9)] ${commonStyles.focus}`
  const action = (
    <>
      {actionLabel} <span aria-hidden="true">›</span>
    </>
  )

  return (
    <div
      className={`flex min-h-[78px] w-[782px] max-w-full items-center justify-between gap-[16px] bg-[var(--theme-surface,#fff)] px-[22px] py-[10px] ${className}`}
    >
      <div className="min-w-0 space-y-[7px] leading-[normal]">
        <p className="text-[16px] font-medium text-[var(--theme-text,#171a21)]">{title}</p>
        <p className="text-[13px] [overflow-wrap:anywhere] text-[var(--theme-muted,#6e7887)]">{description}</p>
      </div>
      {status ? (
        <span className={actionClasses}>{actionLabel}</span>
      ) : href ? (
        <Link
          to={href}
          aria-label={`${title} ${actionLabel}`}
          className={`${actionClasses} hover:underline`}
        >
          {action}
        </Link>
      ) : (
        <button
          type="button"
          aria-label={`${title} ${actionLabel}`}
          disabled={!onAction}
          onClick={onAction}
          className={`${actionClasses} enabled:cursor-pointer enabled:hover:underline`}
        >
          {action}
        </button>
      )}
    </div>
  )
}
