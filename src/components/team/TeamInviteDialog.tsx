import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ApiError, getApiErrorMessage } from '../../services/api'
import InlineFeedback from '../feedback/InlineFeedback'
import { commonStyles } from '../common/styles'
import TeamCreateButton from './TeamCreateButton'

export type TeamInviteDialogProps = {
  teamName: string
  teamCode?: string
  onClose: () => void
  onInviteEmail?: (email: string) => Promise<void>
}

export default function TeamInviteDialog({
  teamName,
  teamCode,
  onClose,
  onInviteEmail,
}: TeamInviteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const emailInputId = useId()
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState<{
    message: string
    tone: 'error' | 'success' | 'info'
  } | null>(null)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    return () => {
      dialog.close()
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [])

  const handleInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || !onInviteEmail || sending) return

    setSending(true)
    setMessage(null)
    try {
      await onInviteEmail(normalizedEmail)
      setEmail('')
      setMessage({ message: '초대 메일을 보냈습니다.', tone: 'success' })
    } catch (error) {
      setMessage({
        message:
          error instanceof ApiError && error.status === 409
            ? '이미 팀에 가입된 이메일입니다.'
            : getApiErrorMessage(error, '초대 메일을 보내지 못했습니다.'),
        tone: 'error',
      })
    } finally {
      setSending(false)
    }
  }

  const copyCode = async () => {
    if (!teamCode) return
    try {
      await navigator.clipboard.writeText(teamCode)
      setMessage({ message: '팀 코드를 복사했습니다.', tone: 'success' })
    } catch {
      setMessage({ message: '코드를 복사할 수 없습니다. 직접 복사해 주세요.', tone: 'error' })
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${emailInputId}-title`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const bounds = event.currentTarget.getBoundingClientRect()
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          onClose()
      }}
      className="m-auto max-h-[calc(100svh-32px)] w-[720px] max-w-[calc(100vw-32px)] overflow-y-auto rounded-[16px] border border-[var(--theme-border,#e5e7eb)] bg-[var(--theme-surface,#fff)] p-0 text-[var(--theme-text,#16181d)] shadow-xl backdrop:bg-black/40"
    >
      <form onSubmit={handleInvite} className="flex flex-col gap-6 p-4 sm:p-8">
        <header>
          <h2 id={`${emailInputId}-title`} className="text-2xl font-semibold">
            팀원 초대
          </h2>
          <p className="mt-2 text-sm text-[var(--theme-muted,#737b88)]">{teamName}</p>
        </header>

        <div className="flex flex-col gap-2">
          {teamCode && (
            <section className="flex min-w-0 flex-col gap-3 rounded-xl p-3 sm:p-4">
              <h3 className="text-[16px] font-semibold sm:text-[18px]">팀 코드로 초대</h3>
              <button
                type="button"
                aria-label="팀 코드 복사"
                title="팀 코드 복사"
                onClick={copyCode}
                className={`group relative flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-[var(--theme-raised,#f1f5f9)] px-3 py-3 text-[clamp(1rem,4vw,1.375rem)] font-semibold tracking-[0.08em] text-[var(--theme-link,#2563eb)] ${commonStyles.focus}`}
              >
                <span>{teamCode}</span>
                <span className="absolute right-3 rounded-md bg-[var(--theme-surface,#fff)] px-2 py-1 text-xs font-medium tracking-normal text-[var(--theme-link,#2563eb)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none">
                  복사
                </span>
              </button>
            </section>
          )}

          <section className="flex min-w-0 flex-col gap-3 rounded-xl p-3 pb-0 sm:p-4 sm:pb-0">
            <h3 className="text-[16px] font-semibold sm:text-[18px]">이메일로 초대하기</h3>
            <input
              id={emailInputId}
              aria-label="이메일 주소"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.currentTarget.value)
                setMessage(null)
              }}
              placeholder="example@email.com"
              disabled={!onInviteEmail || sending}
              className={`h-12 w-full rounded-lg border border-[var(--theme-control-border,#e3e6eb)] px-3 text-base font-normal outline-none focus-visible:border-[var(--theme-focus,#2563eb)] focus-visible:ring-2 focus-visible:ring-[var(--theme-focus,#2563eb)]/20 sm:px-4 sm:text-lg ${commonStyles.focus}`}
            />
            <div className="min-h-[28px]">
              {message && (
                <InlineFeedback message={message.message} tone={message.tone} variant="inline" />
              )}
            </div>
          </section>
        </div>

        <footer className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            className={`h-11 cursor-pointer rounded-lg border border-[var(--theme-border,#e3e6eb)] px-5 text-sm font-medium hover:bg-[var(--theme-hover,#f6f7f9)] ${commonStyles.focus}`}
          >
            닫기
          </button>
          <TeamCreateButton
            type="submit"
            disabled={!onInviteEmail || sending}
            title={onInviteEmail ? undefined : '팀장과 부팀장이 이메일로 초대할 수 있습니다'}
            className="w-full sm:w-auto"
          >
            {sending ? '발송 중…' : '이메일로 초대'}
          </TeamCreateButton>
        </footer>
      </form>
    </dialog>
  )
}
