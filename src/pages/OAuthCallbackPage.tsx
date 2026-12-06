import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ApiError, getApiErrorMessage } from '../services/api'
import { getCurrentUser } from '../services/auth'
import { getPendingTeamInvitation, teamInvitationPath } from '../services/pendingTeamInvitation'

export default function OAuthCallbackPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const finishLogin = async () => {
      try {
        const user = await getCurrentUser()
        if (!active) return
        navigate(getPendingTeamInvitation() ? teamInvitationPath : '/teams', {
          replace: true,
          state: { accountName: user.nickname, email: user.email, user },
        })
      } catch (reason) {
        if (!active) return
        setError(
          reason instanceof ApiError && reason.status === 401
            ? '소셜 로그인을 완료하지 못했습니다. 다시 시도해 주세요.'
            : getApiErrorMessage(reason, '로그인 정보를 확인하지 못했습니다.'),
        )
      }
    }
    void finishLogin()
    return () => {
      active = false
    }
  }, [location.search, navigate])

  return (
    <main className="flex min-h-svh items-center justify-center px-6 text-center text-[var(--theme-text,#16181d)]">
      <section className="w-full max-w-md">
        {error ? (
          <>
            <h1 className="text-2xl font-semibold">소셜 로그인 실패</h1>
            <p role="alert" className="mt-4 text-sm text-[var(--theme-danger,#b42318)]">
              {error}
            </p>
            <Link
              className="mt-6 inline-flex rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white"
              to="/login"
            >
              로그인으로 돌아가기
            </Link>
          </>
        ) : (
          <p role="status" className="text-[16px] text-[var(--theme-muted,#475569)]">
            소셜 로그인 정보를 확인하고 있습니다.
          </p>
        )}
      </section>
    </main>
  )
}
