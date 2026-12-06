import { useEffect, useId, useRef } from 'react'
import type { SignupTerm } from '../../services/auth'

export default function TermDetailsDialog({
  term,
  onClose,
}: {
  term: Pick<SignupTerm, 'title' | 'content'>
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="m-auto max-h-[min(80svh,43.75rem)] w-[min(40rem,calc(100%-2rem))] max-w-none overflow-y-auto rounded-[0.75rem] bg-[var(--theme-surface,#fff)] p-0 text-[var(--theme-text,#16181D)] shadow-xl backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-5 p-[clamp(1.25rem,3.33cqw,2rem)]">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-[1.25rem] font-semibold">
            {term.title}
          </h2>
          <button
            type="button"
            aria-label="약관 상세 닫기"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center text-2xl leading-none text-[var(--theme-muted,#777)]"
          >
            ×
          </button>
        </div>
        <p className="text-[1rem] leading-7 whitespace-pre-wrap text-[var(--theme-muted,#555)]">{term.content}</p>
      </div>
    </dialog>
  )
}
