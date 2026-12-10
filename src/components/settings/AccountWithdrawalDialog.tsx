import { useEffect, useId, useRef, useState } from 'react'
import { getApiErrorMessage, getApiErrorStatus } from '../../services/errors'
import { commonStyles } from '../common/styles'

export default function AccountWithdrawalDialog({
  onWithdraw,
  onClose,
}: {
  onWithdraw: () => Promise<void>
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const submittingRef = useRef(false)
  const titleId = useId()
  const descriptionId = useId()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [])

  const closeDialog = () => {
    dialogRef.current?.close()
    onClose()
  }

  const confirmWithdrawal = async () => {
    if (submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    setError('')
    try {
      await onWithdraw()
    } catch (reason) {
      setError(
        getApiErrorStatus(reason) === 409
          ? '다른 팀원이 있는 팀의 리더 권한을 위임한 뒤 탈퇴해 주세요.'
          : getApiErrorMessage(reason, '회원탈퇴 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.'),
      )
      return
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
    closeDialog()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault()
        if (!submittingRef.current) closeDialog()
      }}
      className="m-auto max-h-[calc(100svh-32px)] w-[calc(100%-32px)] max-w-[440px] overflow-y-auto rounded-xl bg-[var(--theme-surface,#fff)] p-6 text-[var(--theme-text,#171a21)] shadow-xl backdrop:bg-black/50 sm:p-8"
    >
      <h2 id={titleId} className="text-xl font-semibold">
        회원탈퇴를 진행할까요?
      </h2>
      <p id={descriptionId} className="mt-3 text-sm leading-6 text-[var(--theme-muted,#6e7887)]">
        탈퇴하면 계정 정보와 로그인 수단이 정리되며, 팀 자료의 작성 이력은 유지됩니다.
        다른 팀원이 있는 팀의 리더는 먼저 권한을 위임해야 합니다. 혼자 있는 팀이라면 바로 탈퇴할 수 있습니다.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-[var(--theme-danger,#b42318)]">
          {error}
        </p>
      )}
      {submitting && (
        <p role="status" className="mt-3 text-sm">
          회원탈퇴 요청을 처리하고 있습니다.
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          autoFocus
          disabled={submitting}
          onClick={closeDialog}
          className={`rounded-lg border border-[var(--theme-border,#e4e8ef)] px-4 py-2 text-sm font-medium enabled:cursor-pointer disabled:opacity-50 ${commonStyles.focus}`}
        >
          취소
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={() => void confirmWithdrawal()}
          className={`rounded-lg bg-[#b42318] px-4 py-2 text-sm font-semibold text-white enabled:cursor-pointer enabled:hover:bg-[#912018] disabled:opacity-50 ${commonStyles.focus}`}
        >
          회원탈퇴
        </button>
      </div>
    </dialog>
  )
}
