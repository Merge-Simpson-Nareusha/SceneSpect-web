import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import AuthFormField from '../components/auth/AuthFormField'
import Button from '../components/auth/Button'
import scenespectLogoLight from '../assets/logos/scenespect-logo-light.svg'
import scenespectLogoSymbol from '../assets/logos/scenespect-logo-symbol.svg'
import { getApiErrorMessage } from '../services/api'
import { requestPasswordReset } from '../services/auth'
import {
  passwordResetCompletionChannel,
  passwordResetWindowName,
} from '../services/passwordResetPopup'

function PasswordResetPage({ requestReset = requestPasswordReset, onClose }: {
  requestReset?: typeof requestPasswordReset
  onClose?: () => void
} = {}) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (
      !notice ||
      window.name !== passwordResetWindowName ||
      typeof BroadcastChannel === 'undefined'
    )
      return
    const channel = new BroadcastChannel(passwordResetCompletionChannel)
    channel.onmessage = (event) => {
      if (event.data === 'completed') window.close()
    }
    return () => channel.close()
  }, [notice])

  const handleRequest = async () => {
    if (submitting) return
    if (!email.trim()) {
      setError('가입한 이메일을 입력해 주세요.')
      setNotice('')
      return
    }

    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      const response = await requestReset(email.trim())
      setNotice(response.message)
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          '비밀번호 재설정 안내를 요청하지 못했습니다. 잠시 후 다시 시도해 주세요.',
        ),
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--theme-surface,#fff)] px-6 py-10">
      <section className="w-full max-w-[420px]">
        <header className="mb-8 flex flex-col items-start gap-3">
          <img src={scenespectLogoSymbol} alt="SceneSpect 심볼" className="h-8 w-auto" />
          <img src={scenespectLogoLight} alt="SceneSpect" className="h-10 w-auto" />
        </header>

        <h1 className="text-2xl font-semibold text-[var(--theme-text,#16181D)]">비밀번호 찾기</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--theme-muted,#6B7280)]">
          가입한 이메일을 입력하면, 계정이 존재하는 경우 비밀번호 재설정 안내를 보내드립니다.
        </p>

        <form
          className="mt-8 flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault()
            void handleRequest()
          }}
        >
          <AuthFormField
            name="email"
            type="email"
            label="이메일"
            placeholder="example@email.com"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.currentTarget.value)
              setError('')
              setNotice('')
            }}
          />

          <p
            aria-live="polite"
            aria-atomic="true"
            className={`min-h-[1.5em] text-sm ${error ? 'text-[var(--theme-danger,#EF4444)]' : notice ? 'text-[var(--theme-success,#16A34A)]' : 'invisible'}`}
          >
            {error || notice || '\u00a0'}
          </p>

          <Button type="submit" disabled={submitting}>
            {submitting ? '요청 중...' : '재설정 안내 받기'}
          </Button>

          <button
            type="button"
            onClick={() => {
              if (onClose) return onClose()
              if (window.opener) window.close()
              navigate('/login', { replace: true })
            }}
            className="w-full cursor-pointer py-2 text-sm text-[var(--theme-muted,#6B7280)] hover:text-[var(--theme-text,#16181D)]"
          >
            창 닫기
          </button>
        </form>
      </section>
    </main>
  )
}

export default PasswordResetPage
