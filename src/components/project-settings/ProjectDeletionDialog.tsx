import { useEffect, useId, useRef, useState } from 'react'
import { getApiErrorMessage } from '../../services/errors'
import { commonStyles } from '../common/styles'

export type ProjectDeletionAction =
  | { kind: 'delete'; projectName: string; submit: () => Promise<void> }
  | { kind: 'request'; projectName: string; submit: (message: string) => Promise<unknown> }

const messageLimit = 2000

export default function ProjectDeletionDialog({
  action,
  onClose,
}: {
  action: ProjectDeletionAction
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const submitLock = useRef(false)
  const id = useId()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [requested, setRequested] = useState(false)
  const { projectName } = action
  const direct = action.kind === 'delete'
  const trimmedMessage = message.trim()
  const tooLong = Array.from(trimmedMessage).length > messageLimit

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [])

  useEffect(() => {
    if (requested) closeButtonRef.current?.focus()
  }, [requested])

  const closeDialog = () => {
    dialogRef.current?.close()
    onClose()
  }

  const submit = async () => {
    if (submitLock.current || requested || (!direct && tooLong)) return
    submitLock.current = true
    setSubmitting(true)
    setError('')
    try {
      if (action.kind === 'delete') {
        await action.submit()
        closeDialog()
      } else {
        await action.submit(trimmedMessage)
        setRequested(true)
      }
    } catch (reason) {
      setError(
        getApiErrorMessage(
          reason,
          direct ? '프로젝트를 삭제하지 못했습니다.' : '삭제 신청을 보내지 못했습니다.',
        ),
      )
    } finally {
      submitLock.current = false
      setSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault()
        if (!submitLock.current) closeDialog()
      }}
      className="m-auto max-h-[calc(100svh-32px)] w-[calc(100%-32px)] max-w-[440px] overflow-y-auto rounded-xl bg-[var(--theme-surface,#fff)] p-6 text-[var(--theme-text,#171a21)] shadow-xl backdrop:bg-black/50 sm:p-8"
    >
      <form
        aria-busy={submitting}
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <h2 id={`${id}-title`} className="text-xl font-semibold">
          {direct ? '프로젝트를 삭제할까요?' : '프로젝트 삭제 신청'}
        </h2>
        <p
          id={`${id}-description`}
          className="mt-3 text-sm leading-6 wrap-anywhere text-[var(--theme-muted,#6e7887)]"
        >
          {direct
            ? `‘${projectName}’ 프로젝트를 삭제합니다. 삭제한 프로젝트는 복구할 수 없습니다.`
            : `‘${projectName}’ 프로젝트의 삭제를 팀장 또는 부팀장에게 신청합니다.`}
        </p>
        {!direct && !requested && (
          <div className="mt-4 space-y-2">
            <label htmlFor={`${id}-message`} className="block text-sm font-medium">
              신청 메시지 (선택)
            </label>
            <textarea
              id={`${id}-message`}
              aria-describedby={`${id}-message-help`}
              aria-invalid={tooLong || undefined}
              rows={4}
              autoFocus
              disabled={submitting}
              value={message}
              onChange={(event) => setMessage(event.currentTarget.value)}
              className={`block w-full resize-y rounded-lg border border-[var(--theme-border,#e4e8ef)] px-3 py-2 text-sm ${commonStyles.focus}`}
            />
            <p
              id={`${id}-message-help`}
              className={`text-xs ${tooLong ? 'text-[var(--theme-danger,#b42318)]' : 'text-[var(--theme-muted,#6e7887)]'}`}
            >
              {tooLong ? '신청 메시지는 2,000자 이내로 입력해 주세요.' : '최대 2,000자'}
            </p>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-[var(--theme-danger,#b42318)]">
            {error}
          </p>
        )}
        {requested && (
          <p role="status" className="mt-3 text-sm text-[var(--theme-link,#2563eb)]">
            삭제 신청을 보냈습니다.
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            ref={closeButtonRef}
            type="button"
            autoFocus={direct}
            disabled={submitting}
            onClick={closeDialog}
            className={`rounded-lg border border-[var(--theme-border,#e4e8ef)] px-4 py-2 text-sm font-medium enabled:cursor-pointer disabled:opacity-50 ${commonStyles.focus}`}
          >
            {requested ? '닫기' : '취소'}
          </button>
          {!requested && (
            <button
              type="submit"
              disabled={submitting || (!direct && tooLong)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold text-white enabled:cursor-pointer disabled:opacity-50 ${direct ? 'bg-[#b42318] enabled:hover:bg-[#912018]' : 'theme-primary bg-[#2563eb] enabled:hover:bg-[var(--theme-primary-hover,#1d4ed8)]'} ${commonStyles.focus}`}
            >
              {submitting ? '처리 중…' : direct ? '프로젝트 삭제' : '삭제 신청 보내기'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  )
}
