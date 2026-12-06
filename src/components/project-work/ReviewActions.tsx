import { useRef } from 'react'
import moreIcon from '../../assets/icons/team/card-more.svg'
import { commonStyles } from '../common/styles'

type ReviewActionsProps = {
  label: string
  disabled: boolean
  className?: string
  onEdit: () => void
  onDelete: () => void
}

export default function ReviewActions({
  label,
  disabled,
  className,
  onEdit,
  onDelete,
}: ReviewActionsProps) {
  const summaryRef = useRef<HTMLElement>(null)
  const detailsRef = useRef<HTMLDetailsElement>(null)
  const close = (restoreFocus = false) => {
    if (detailsRef.current) detailsRef.current.open = false
    if (restoreFocus) summaryRef.current?.focus()
  }

  return (
    <details
      ref={detailsRef}
      className={className}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.preventDefault()
          close(true)
        }
      }}
    >
      <summary
        ref={summaryRef}
        aria-label={label}
        className={`flex size-7 cursor-pointer list-none items-center justify-center rounded-[6px] hover:bg-[var(--theme-hover,#eef1f5)] [&::-webkit-details-marker]:hidden ${commonStyles.focus}`}
      >
        <img src={moreIcon} alt="" className="theme-icon w-[13px] opacity-70" />
      </summary>
      <div className="absolute top-full right-0 z-10 mt-1 min-w-[84px] rounded-[7px] border border-[var(--theme-border,#e3e6eb)] bg-[var(--theme-surface,#fff)] p-1 shadow-sm">
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            close()
            onEdit()
          }}
          className={`block w-full rounded px-3 py-1.5 text-left text-[13px] hover:bg-[var(--theme-selected,#eff5ff)] disabled:opacity-50 ${commonStyles.focus}`}
        >
          수정
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            close(true)
            onDelete()
          }}
          className={`block w-full rounded px-3 py-1.5 text-left text-[13px] text-[var(--theme-danger,#c33740)] hover:bg-[var(--theme-danger-surface,#fff3f4)] disabled:opacity-50 ${commonStyles.focus}`}
        >
          삭제
        </button>
      </div>
    </details>
  )
}
