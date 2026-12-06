import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import AuthFormField from '../components/auth/AuthFormField'
import Button from '../components/auth/Button'
import scenespectLogoLight from '../assets/logos/scenespect-logo-light.svg'
import scenespectLogoSymbol from '../assets/logos/scenespect-logo-symbol.svg'
import { ApiError, getApiErrorMessage } from '../services/api'
import { resetPassword } from '../services/auth'
import { passwordResetCompletionChannel } from '../services/passwordResetPopup'

function PasswordChangePage({
  changePassword = resetPassword,
  changeAuthenticatedPassword,
}: {
  changePassword?: typeof resetPassword
  changeAuthenticatedPassword?: (
    current: string,
    password: string,
    confirmation: string,
  ) => Promise<void>
} = {}) {
  const navigate = useNavigate()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [params] = useSearchParams()
  const token = params.get('token')?.trim() ?? ''
  const tokenError =
    token || changeAuthenticatedPassword
      ? ''
      : '재설정 링크가 올바르지 않거나 만료되었습니다. 이메일에서 다시 열어 주세요.'
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [])

  const closeReset = (completed = false) => {
    dialogRef.current?.close()
    if (changeAuthenticatedPassword) {
      navigate(completed ? '/login' : '/settings', { replace: true })
      return
    }
    if (window.opener) window.close()
    navigate('/login', { replace: true, state: { passwordResetComplete: completed } })
  }

  const handleReset = async () => {
    if (submitting) return
    if (tokenError) return
    if (changeAuthenticatedPassword && !currentPassword) {
      setError('현재 비밀번호를 입력해 주세요.')
      return
    }
    if (password.length < 12 || password.length > 72) {
      setError('비밀번호는 12자 이상 72자 이하로 입력해 주세요.')
      return
    }
    if (!/[A-Za-z]/.test(password) || !/[^\p{L}\p{N}\s]/u.test(password)) {
      setError('비밀번호에 영문과 특수문자를 포함해 주세요.')
      return
    }
    if (password !== passwordConfirmation) {
      setError('비밀번호 확인이 일치하지 않습니다.')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      if (changeAuthenticatedPassword) {
        await changeAuthenticatedPassword(currentPassword, password, passwordConfirmation)
      } else {
        const response = await changePassword(token, password, passwordConfirmation)
        if (!response.reset) {
          setError('비밀번호를 변경하지 못했습니다. 재설정 링크를 확인해 주세요.')
          return
        }
      }
    } catch (requestError) {
      setError(
        changeAuthenticatedPassword &&
          requestError instanceof ApiError &&
          requestError.status === 401
          ? '현재 비밀번호 또는 로그인 상태를 확인해 주세요.'
          : getApiErrorMessage(
              requestError,
              '비밀번호를 변경하지 못했습니다. 재설정 링크를 확인한 뒤 다시 시도해 주세요.',
            ),
      )
      return
    } finally {
      setSubmitting(false)
    }

    if (!changeAuthenticatedPassword && typeof BroadcastChannel !== 'undefined') {
      try {
        const channel = new BroadcastChannel(passwordResetCompletionChannel)
        channel.postMessage('completed')
        channel.close()
      } catch {
        // 다른 창으로 알림을 보낼 수 없어도 이 창의 재설정은 완료되었습니다.
      }
    }
    closeReset(true)
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="password-change-title"
      onCancel={(event) => {
        event.preventDefault()
        if (!submitting) closeReset()
      }}
      className="m-auto max-h-[calc(100svh-32px)] w-[calc(100%-32px)] max-w-[480px] overflow-y-auto rounded-2xl bg-[var(--theme-surface,#fff)] p-6 backdrop:bg-[#111827]/50 sm:p-8"
    >
      <header className="mb-8 flex flex-col items-start gap-3">
        <img src={scenespectLogoSymbol} alt="SceneSpect 심볼" className="h-8 w-auto" />
        <img src={scenespectLogoLight} alt="SceneSpect" className="theme-icon h-10 w-auto" />
      </header>

      <h1 id="password-change-title" className="text-2xl font-semibold text-[var(--theme-text,#16181D)]">
        {changeAuthenticatedPassword ? '계정 비밀번호 변경' : '새 비밀번호 설정'}
      </h1>
      <p className="mt-3 text-sm leading-6 text-[var(--theme-muted,#6B7280)]">
        새 비밀번호를 입력해 주세요. 비밀번호는 12자 이상 72자 이하이며, 영문과 특수문자를 포함해야
        합니다.
      </p>

      <form
        className="mt-8 flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          void handleReset()
        }}
      >
        {changeAuthenticatedPassword && (
          <AuthFormField
            name="currentPassword"
            type="password"
            label="현재 비밀번호"
            autoComplete="current-password"
            required
            showPasswordToggle
            value={currentPassword}
            onChange={(event) => {
              setCurrentPassword(event.currentTarget.value)
              setError('')
            }}
          />
        )}
        <AuthFormField
          name="password"
          type="password"
          label="새 비밀번호"
          placeholder="새 비밀번호를 입력해 주세요"
          required
          autoComplete="new-password"
          showPasswordToggle
          showPasswordRule
          maxLength={72}
          value={password}
          onChange={(event) => {
            setPassword(event.currentTarget.value)
            setError('')
          }}
        />
        <AuthFormField
          name="passwordConfirmation"
          type="password"
          label="새 비밀번호 확인"
          placeholder="새 비밀번호를 다시 입력해 주세요"
          required
          autoComplete="new-password"
          showPasswordToggle
          maxLength={72}
          value={passwordConfirmation}
          onChange={(event) => {
            setPasswordConfirmation(event.currentTarget.value)
            setError('')
          }}
        />

        {tokenError && (
          <p role="alert" className="text-sm text-[var(--theme-danger,#EF4444)]">
            {tokenError}
          </p>
        )}
        <p
          aria-live="polite"
          aria-atomic="true"
          className={`min-h-[1.5em] text-sm ${error ? 'text-[var(--theme-danger,#EF4444)]' : 'invisible'}`}
        >
          {error || '\u00a0'}
        </p>

        <Button type="submit" disabled={submitting || Boolean(tokenError)}>
          {submitting ? '변경 중...' : '비밀번호 변경'}
        </Button>

        <button
          type="button"
          disabled={submitting}
          onClick={() => closeReset()}
          className="text-center text-sm text-[var(--theme-muted,#6B7280)] hover:text-[var(--theme-text,#16181D)]"
        >
          {changeAuthenticatedPassword ? '설정으로 돌아가기' : '로그인으로 돌아가기'}
        </button>
      </form>
    </dialog>
  )
}

export default PasswordChangePage
