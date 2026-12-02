import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ApiError, getApiErrorMessage } from '../services/api'
import type { SignupTerm } from '../services/auth'
import {
  completeOAuthSignup,
  getOAuthSignupTerms,
  sendOAuthVerificationCode,
  verifyOAuthEmail,
} from '../services/oauth'
import { createTeam, getTeams } from '../services/teams'
import { getPendingTeamInvitation, teamInvitationPath } from '../services/pendingTeamInvitation'

function readEmailVerificationRequirement(params: URLSearchParams) {
  const value =
    params.get('requiresEmailVerification') ??
    params.get('emailVerificationRequired') ??
    params.get('verifyEmail') ??
    params.get('verificationRequired') ??
    params.get('emailVerification')
  return (
    value?.toLowerCase() === 'true' ||
    value === '1' ||
    params.get('emailVerified')?.toLowerCase() === 'false'
  )
}

export default function OAuthSignupPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const params = useMemo(() => new URLSearchParams(location.search), [location.search])
  const oauthSessionId = params.get('oauthSessionId') ?? ''
  const [terms, setTerms] = useState<SignupTerm[]>([])
  const [consents, setConsents] = useState<Record<string, boolean>>({})
  const [nickname, setNickname] = useState(params.get('nickname') ?? params.get('name') ?? '')
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [emailCode, setEmailCode] = useState('')
  const [verificationRequired, setVerificationRequired] = useState(
    readEmailVerificationRequirement(params),
  )
  const [verificationSent, setVerificationSent] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const [loadingTerms, setLoadingTerms] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const loadTerms = async () => {
      if (!oauthSessionId) {
        setError('가입 세션 정보가 없습니다. 소셜 가입을 다시 시작해 주세요.')
        setLoadingTerms(false)
        return
      }
      try {
        const result = await getOAuthSignupTerms()
        if (!active) return
        setTerms(result.terms)
        setConsents(Object.fromEntries(result.terms.map((term) => [term.id, false])))
      } catch (reason) {
        if (!active) return
        setError(getApiErrorMessage(reason, '약관을 불러오지 못했습니다.'))
      } finally {
        if (active) setLoadingTerms(false)
      }
    }
    void loadTerms()
    return () => {
      active = false
    }
  }, [oauthSessionId])

  const allRequiredAccepted =
    terms.length > 0 && terms.every((term) => !term.required || consents[term.id])

  const handleSendCode = async () => {
    if (!oauthSessionId || !email.trim()) {
      setError('인증받을 이메일 주소를 입력해 주세요.')
      return
    }
    setError('')
    try {
      await sendOAuthVerificationCode(oauthSessionId, email.trim())
      setVerificationRequired(true)
      setVerificationSent(true)
    } catch (reason) {
      setError(getApiErrorMessage(reason, '인증 코드를 보내지 못했습니다.'))
    }
  }

  const handleVerifyCode = async () => {
    setError('')
    try {
      const result = await verifyOAuthEmail(oauthSessionId, emailCode.trim())
      if (!result.verified) throw new Error('인증 코드를 확인해 주세요.')
      setEmailVerified(true)
    } catch (reason) {
      setError(getApiErrorMessage(reason, '이메일 인증을 완료하지 못했습니다.'))
    }
  }

  const handleComplete = async () => {
    if (submitting) return
    if (!nickname.trim()) {
      setError('닉네임을 입력해 주세요.')
      return
    }
    if (!allRequiredAccepted) {
      setError('필수 약관에 동의해 주세요.')
      return
    }
    if (verificationRequired && !emailVerified) {
      setError('먼저 이메일 인증을 완료해 주세요.')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const user = await completeOAuthSignup({
        oauthSessionId,
        nickname: nickname.trim(),
        consents: terms.map((term) => ({
          termId: term.id,
          accepted: Boolean(consents[term.id]),
        })),
      })
      const hasPendingInvitation = Boolean(getPendingTeamInvitation())
      if (!hasPendingInvitation) {
        try {
          const { teams } = await getTeams()
          const defaultTeamName = `${user.nickname.trim() || user.email.split('@')[0]}의 팀`
          if (!teams.some((team) => team.name === defaultTeamName)) {
            const { team } = await createTeam({ name: defaultTeamName, description: '' })
            if (team.joinCode) {
              sessionStorage.setItem(`scenespect.team.${team.id}.joinCode`, team.joinCode)
            }
          }
        } catch {
          // 가입 세션은 완료했으므로 기본 팀 준비가 실패해도 팀 목록으로 이동합니다.
        }
      }
      navigate(hasPendingInvitation ? teamInvitationPath : '/teams', {
        replace: true,
        state: { accountName: user.nickname, email: user.email, user },
      })
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 410) {
        setVerificationRequired(true)
        setError('가입을 완료하려면 이메일 인증이 필요합니다. 이메일 인증 후 다시 시도해 주세요.')
      } else {
        setError(
          reason instanceof ApiError && reason.status === 409
            ? '이미 사용 중인 닉네임 또는 이메일입니다.'
            : getApiErrorMessage(reason, '소셜 회원가입을 완료하지 못했습니다.'),
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-[#f8fafc] px-5 py-10 text-[#16181d]">
      <section className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-sm sm:p-9">
        <h1 className="text-2xl font-semibold">소셜 회원가입 마무리</h1>
        <p className="mt-2 text-sm leading-6 text-[#64748b]">
          닉네임과 약관 동의를 확인하면 가입이 완료됩니다.
        </p>

        {loadingTerms ? (
          <p role="status" className="mt-8 text-sm text-[#64748b]">
            가입 약관을 불러오는 중입니다.
          </p>
        ) : (
          <div className="mt-7 space-y-6">
            <label className="block text-sm font-semibold">
              닉네임
              <input
                value={nickname}
                onChange={(event) => setNickname(event.currentTarget.value)}
                maxLength={30}
                className="mt-2 h-12 w-full rounded-lg border border-[#d9dee7] px-4 font-normal"
                autoComplete="nickname"
              />
            </label>

            {verificationRequired && (
              <div className="space-y-3 rounded-xl border border-[#e2e8f0] p-4">
                <label className="block text-sm font-semibold">
                  이메일 인증
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.currentTarget.value)}
                    placeholder="이메일 주소"
                    className="mt-2 h-11 w-full rounded-lg border border-[#d9dee7] px-3 font-normal"
                    autoComplete="email"
                  />
                </label>
                {!verificationSent ? (
                  <button
                    type="button"
                    onClick={() => void handleSendCode()}
                    className="rounded-lg border border-[#cbd5e1] px-4 py-2 text-sm font-semibold"
                  >
                    인증 코드 받기
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={emailCode}
                      onChange={(event) =>
                        setEmailCode(event.currentTarget.value.replace(/\D/g, '').slice(0, 6))
                      }
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="6자리 인증 코드"
                      className="h-11 min-w-0 flex-1 rounded-lg border border-[#d9dee7] px-3"
                    />
                    <button
                      type="button"
                      onClick={() => void handleVerifyCode()}
                      disabled={emailCode.length !== 6 || emailVerified}
                      className="rounded-lg bg-[#2563eb] px-4 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      {emailVerified ? '인증 완료' : '확인'}
                    </button>
                  </div>
                )}
              </div>
            )}

            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold">약관 동의</legend>
              {terms.map((term) => (
                <label
                  key={term.id}
                  className="flex items-start gap-3 rounded-lg border border-[#e2e8f0] p-3 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(consents[term.id])}
                    onChange={(event) =>
                      setConsents((current) => ({
                        ...current,
                        [term.id]: event.currentTarget.checked,
                      }))
                    }
                    className="mt-1 accent-[#2563eb]"
                  />
                  <span>
                    <strong>
                      {term.required ? '[필수] ' : '[선택] '}
                      {term.title}
                    </strong>
                    <span className="mt-1 block text-xs leading-5 whitespace-pre-wrap text-[#64748b]">
                      {term.content}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>

            {error && (
              <p role="alert" className="text-sm text-[#b42318]">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={() => void handleComplete()}
              disabled={submitting || loadingTerms || !allRequiredAccepted}
              className="h-12 w-full rounded-lg bg-[#2563eb] text-sm font-semibold text-white hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? '가입 완료 중...' : '동의하고 가입 완료'}
            </button>
          </div>
        )}
      </section>
    </main>
  )
}
