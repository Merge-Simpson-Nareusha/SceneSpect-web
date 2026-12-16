import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import BrandLogo from '../components/common/BrandLogo'
import Button from '../components/auth/Button'
import { ExceptionState, InlineFeedback } from '../components/feedback'
import { ApiError, getApiErrorMessage } from '../services/api'
import { getCurrentUser } from '../services/auth'
import {
  clearPendingTeamInvitation,
  getPendingTeamInvitation,
  isTeamInvitationToken,
  savePendingTeamInvitation,
} from '../services/pendingTeamInvitation'
import { acceptTeamInvitation } from '../services/teams'

export default function TeamInvitationPage() {
  const { hash, pathname } = useLocation()
  const navigate = useNavigate()
  const token = hash ? hash.slice(1) : (getPendingTeamInvitation() ?? '')
  const hasInvite = isTeamInvitationToken(token)
  const [account, setAccount] = useState<{
    email?: string
    verified?: boolean
  } | null>(null)
  const [error, setError] = useState('')
  const [inviteFailure, setInviteFailure] = useState<'expired' | 'invalid' | null>(null)
  const [checking, setChecking] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!hash) return
    if (hasInvite) savePendingTeamInvitation(token)
    else clearPendingTeamInvitation()
    navigate(pathname, { replace: true })
  }, [hash, hasInvite, navigate, pathname, token])

  useEffect(() => {
    if (!hasInvite) return
    let active = true
    getCurrentUser()
      .then((user) => {
        if (active) setAccount({ email: user.email, verified: user.emailVerified })
      })
      .catch((reason: unknown) => {
        if (!active) return
        if (reason instanceof ApiError && reason.status === 401) setAccount({})
        else setError(getApiErrorMessage(reason, '로그인 상태를 확인하지 못했습니다.'))
      })
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => {
      active = false
    }
  }, [hasInvite])

  const accept = async () => {
    if (!hasInvite || !account?.verified || submitting) return
    setSubmitting(true)
    setError('')
    setInviteFailure(null)
    try {
      const { teamId } = await acceptTeamInvitation(token)
      clearPendingTeamInvitation()
      navigate(`/teams/${encodeURIComponent(teamId)}/projects`, { replace: true })
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        setAccount({})
      } else {
        if (reason instanceof ApiError && reason.status === 410) {
          clearPendingTeamInvitation()
          setInviteFailure('expired')
        } else if (reason instanceof ApiError && reason.status === 404) {
          setInviteFailure('invalid')
        }
        setError(
          reason instanceof ApiError && reason.status === 403
            ? '초대받은 이메일을 인증한 계정으로 로그인해 주세요.'
            : getApiErrorMessage(reason, '팀 초대를 수락하지 못했습니다.'),
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-5 px-5 py-10 text-[var(--theme-text,#16181d)]">
      <BrandLogo variant="adaptive" width={144} />
      <h1 data-tutorial="team-invitation" className="text-3xl font-semibold">팀 초대</h1>
      {!hasInvite ? (
        <ExceptionState kind="invalidInvitation" reason="invalid" />
      ) : inviteFailure ? (
        <ExceptionState kind="invalidInvitation" reason={inviteFailure} />
      ) : checking ? (
        <p role="status">로그인 상태를 확인하고 있습니다.</p>
      ) : (
        <>
          {account?.verified ? (
            <>
              <p>{account.email} 계정으로 팀에 가입합니다.</p>
              <Button onClick={accept} disabled={submitting}>
                {submitting ? '가입 중…' : '초대 수락'}
              </Button>
            </>
          ) : (
            <p>초대 메일을 받은 주소로 로그인하거나 가입하고 이메일을 인증해 주세요.</p>
          )}
          {error && (
            <InlineFeedback message={error} />
          )}
          <div className="flex flex-wrap gap-4 text-sm font-medium text-[var(--theme-link,#2563eb)]">
            <Link to="/login">{account?.email ? '다른 계정으로 로그인' : '로그인'}</Link>
            <Link to="/signup">회원가입</Link>
          </div>
        </>
      )}
      {hasInvite && !inviteFailure && (
        <Link
          to="/teams"
          onClick={clearPendingTeamInvitation}
          className="w-fit text-sm text-[var(--theme-muted,#555f6e)] underline underline-offset-2"
        >
          내 팀으로 돌아가기
        </Link>
      )}
    </section>
  )
}
