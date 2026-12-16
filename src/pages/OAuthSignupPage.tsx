import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import AuthHomeLink from '../components/auth/AuthHomeLink'
import Button from '../components/auth/Button'
import TermsAgreement from '../components/auth/TermsAgreement'
import { useOpenTutorial } from '../components/tutorial/tutorialContext'
import { invitationTutorialSteps } from '../components/tutorial/tutorialSteps'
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
    params.get('emailRequired') ??
    params.get('requiresEmailVerification') ??
    params.get('emailVerificationRequired') ??
    params.get('verifyEmail') ??
    params.get('verificationRequired') ??
    params.get('emailVerification')
  if (value === null) return params.get('emailVerified')?.toLowerCase() === 'false'
  return value.toLowerCase() === 'true' || value === '1'
}

function getSignupErrorMessage(reason: unknown, fallback: string) {
  if (reason instanceof ApiError && (reason.status === 401 || reason.status === 410)) {
    return '가입 세션이 만료되었습니다. 소셜 회원가입을 다시 시작해 주세요.'
  }
  return getApiErrorMessage(reason, fallback)
}

const fieldClassName =
  'h-12 w-full rounded-lg border border-[var(--theme-border,#d9dee7)] bg-[var(--theme-surface,#fff)] px-4 text-base font-normal outline-none placeholder:text-[var(--theme-muted,#8791a1)] focus-visible:border-[var(--theme-focus,#2563eb)] focus-visible:ring-2 focus-visible:ring-[var(--theme-selected-border,#dbeafe)] read-only:bg-[var(--theme-canvas,#f8fafc)]'

export default function OAuthSignupPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const openTutorial = useOpenTutorial()
  const params = useMemo(() => new URLSearchParams(location.search), [location.search])
  const oauthSessionId = params.get('oauthSessionId') ?? ''
  const [terms, setTerms] = useState<SignupTerm[]>([])
  const [consents, setConsents] = useState<Record<string, boolean>>({})
  const [nickname, setNickname] = useState(params.get('nickname') ?? params.get('name') ?? '')
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [emailCode, setEmailCode] = useState('')
  const verificationRequired = readEmailVerificationRequirement(params)
  const [verificationSent, setVerificationSent] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const [emailRequest, setEmailRequest] = useState<'send' | 'verify' | null>(null)
  const [loadingTerms, setLoadingTerms] = useState(true)
  const [termsError, setTermsError] = useState('')
  const [termsAttempt, setTermsAttempt] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [conflict, setConflict] = useState<'email' | 'linked' | 'unknown' | null>(null)
  const submittingRef = useRef(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const loadTerms = async () => {
      if (!oauthSessionId) {
        setTermsError('가입 세션 정보가 없습니다. 소셜 가입을 다시 시작해 주세요.')
        setLoadingTerms(false)
        return
      }
      try {
        const result = await getOAuthSignupTerms()
        if (!active) return
        if (result.terms.length === 0) {
          setTermsError('가입 약관을 불러오지 못했습니다. 다시 시도해 주세요.')
          return
        }
        setTerms(result.terms)
      } catch (reason) {
        if (!active) return
        setTermsError(getApiErrorMessage(reason, '약관을 불러오지 못했습니다.'))
      } finally {
        if (active) setLoadingTerms(false)
      }
    }
    void loadTerms()
    return () => {
      active = false
    }
  }, [oauthSessionId, termsAttempt])

  const allRequiredAccepted =
    terms.length > 0 && terms.every((term) => !term.required || consents[term.id])
  const allAccepted = terms.length > 0 && terms.every((term) => consents[term.id])
  const orderedTerms = terms.slice().sort((a, b) => Number(b.required) - Number(a.required))
  const canSubmit = Boolean(
    oauthSessionId &&
    nickname.trim() &&
    allRequiredAccepted &&
    (!verificationRequired || emailVerified) &&
    !conflict &&
    !submitting,
  )

  const handleSendCode = async () => {
    if (emailRequest) return
    if (!oauthSessionId || !email.trim()) {
      setError('인증받을 이메일 주소를 입력해 주세요.')
      return
    }
    setError('')
    setEmailRequest('send')
    try {
      await sendOAuthVerificationCode(oauthSessionId, email.trim())
      setVerificationSent(true)
    } catch (reason) {
      setError(getSignupErrorMessage(reason, '인증 코드를 보내지 못했습니다.'))
    } finally {
      setEmailRequest(null)
    }
  }

  const handleVerifyCode = async () => {
    if (emailRequest || emailCode.length !== 6 || emailVerified) return
    setError('')
    setEmailRequest('verify')
    try {
      const result = await verifyOAuthEmail(oauthSessionId, emailCode.trim())
      if (!result.verified) throw new Error('인증 코드를 확인해 주세요.')
      setEmailVerified(true)
    } catch (reason) {
      setError(getSignupErrorMessage(reason, '이메일 인증을 완료하지 못했습니다.'))
    } finally {
      setEmailRequest(null)
    }
  }

  const handleComplete = async () => {
    if (!canSubmit || submittingRef.current) return

    submittingRef.current = true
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
      openTutorial(hasPendingInvitation ? invitationTutorialSteps : undefined)
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 409) {
        if (reason.code === 'OAUTH_EMAIL_IN_USE') setConflict('email')
        else if (reason.code === 'OAUTH_ALREADY_LINKED') setConflict('linked')
        else setConflict('unknown')
      } else {
        setError(getSignupErrorMessage(reason, '소셜 회원가입을 완료하지 못했습니다.'))
      }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-svh items-center bg-[var(--theme-canvas,#f8fafc)] px-4 py-8 text-[var(--theme-text,#16181d)] sm:px-6 sm:py-14">
      <section
        aria-labelledby="oauth-signup-title"
        className="mx-auto w-full max-w-lg rounded-2xl border border-[var(--theme-border,#e2e8f0)] bg-[var(--theme-surface,#fff)] p-5 shadow-sm sm:p-9"
      >
        <header className="flex flex-col items-start gap-4">
          <AuthHomeLink />
          <div>
            <h1
              id="oauth-signup-title"
              className="text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              소셜 회원가입 마무리
            </h1>
            <p className="mt-2 text-sm leading-6 text-[var(--theme-muted,#475569)]">
              사용할 닉네임을 정하고 필수 약관에 동의해 주세요.
            </p>
          </div>
        </header>

        {loadingTerms ? (
          <p role="status" className="mt-7 rounded-lg bg-[var(--theme-canvas,#f8fafc)] p-4 text-sm text-[var(--theme-muted,#475569)]">
            가입 약관을 불러오는 중입니다.
          </p>
        ) : termsError ? (
          <div className="mt-7 space-y-4">
            <p role="alert" className="rounded-lg bg-[var(--theme-danger-surface,#fef2f2)] p-4 text-sm text-[var(--theme-danger,#b42318)]">
              {termsError}
            </p>
            {oauthSessionId && (
              <Button
                onClick={() => {
                  setLoadingTerms(true)
                  setTermsError('')
                  setTermsAttempt((attempt) => attempt + 1)
                }}
              >
                약관 다시 불러오기
              </Button>
            )}
          </div>
        ) : (
          <form
            className="mt-7 space-y-6"
            aria-busy={submitting}
            onSubmit={(event) => {
              event.preventDefault()
              void handleComplete()
            }}
          >
            <fieldset disabled={submitting || conflict === 'email' || conflict === 'linked'} className="min-w-0 space-y-6">
              <label className="block space-y-2 text-sm font-semibold">
                <span>닉네임</span>
                <input
                  value={nickname}
                  onChange={(event) => {
                    setNickname(event.currentTarget.value)
                    setConflict(null)
                  }}
                  maxLength={30}
                  required
                  className={fieldClassName}
                  placeholder="닉네임을 입력해 주세요"
                  autoComplete="nickname"
                />
              </label>

              {verificationRequired && (
                <fieldset className="min-w-0 space-y-3">
                  <legend className="mb-2 text-sm font-semibold">이메일 인증</legend>
                  <div className="space-y-3 rounded-xl border border-[var(--theme-border,#e2e8f0)] p-3 sm:p-4">
                    <input
                      aria-label="인증받을 이메일"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.currentTarget.value)}
                      readOnly={verificationSent || emailRequest === 'send'}
                      placeholder="이메일 주소"
                      className={fieldClassName}
                      autoComplete="email"
                    />
                    {!verificationSent ? (
                      <Button
                        onClick={() => void handleSendCode()}
                        name={!email.trim() || emailRequest ? 'disabled' : 'default'}
                        disabled={!email.trim() || Boolean(emailRequest)}
                      >
                        {emailRequest === 'send' ? '인증 코드 보내는 중…' : '인증 코드 받기'}
                      </Button>
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <input
                            aria-label="이메일 인증 코드"
                            value={emailCode}
                            onChange={(event) =>
                              setEmailCode(event.currentTarget.value.replace(/\D/g, '').slice(0, 6))
                            }
                            inputMode="numeric"
                            maxLength={6}
                            autoComplete="one-time-code"
                            readOnly={emailVerified || emailRequest === 'verify'}
                            placeholder="6자리 인증 코드"
                            className={`${fieldClassName} min-w-0 flex-1`}
                          />
                          <div className="w-24 shrink-0 [&>button]:min-h-12">
                            <Button
                              onClick={() => void handleVerifyCode()}
                              name={
                                emailCode.length === 6 && !emailRequest && !emailVerified
                                  ? 'default'
                                  : 'disabled'
                              }
                              disabled={
                                emailCode.length !== 6 || Boolean(emailRequest) || emailVerified
                              }
                            >
                              {emailVerified
                                ? '확인 완료'
                                : emailRequest === 'verify'
                                  ? '확인 중…'
                                  : '확인'}
                            </Button>
                          </div>
                        </div>
                        <p role="status" className="text-sm text-[var(--theme-muted,#475569)]">
                          {emailVerified
                            ? '이메일 인증을 완료했습니다.'
                            : '메일로 받은 인증 코드를 입력해 주세요.'}
                        </p>
                      </>
                    )}
                  </div>
                </fieldset>
              )}

              <fieldset className="min-w-0 space-y-2">
                <legend className="mb-2 text-sm font-semibold">약관 동의</legend>
                <TermsAgreement
                  variant="all"
                  checked={allAccepted}
                  onChange={(checked) =>
                    setConsents(Object.fromEntries(terms.map((term) => [term.id, checked])))
                  }
                />
                <div className="rounded-lg border border-[var(--theme-border,#e2e8f0)] py-2">
                  {orderedTerms.map((term) => (
                    <TermsAgreement
                      key={term.id}
                      variant="default"
                      term={term}
                      checked={Boolean(consents[term.id])}
                      onChange={(checked) =>
                        setConsents((current) => ({ ...current, [term.id]: checked }))
                      }
                    />
                  ))}
                </div>
              </fieldset>
            </fieldset>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-[var(--theme-danger-surface,#fef2f2)] px-4 py-3 text-sm leading-6 text-[var(--theme-danger,#b42318)]"
              >
                {error}
              </p>
            )}
            {conflict ? (
              <div className="space-y-3">
                <p role="alert" className="rounded-lg bg-[var(--theme-canvas,#f8fafc)] p-4 text-sm leading-6 break-keep">
                  {conflict === 'email'
                    ? '이미 가입한 이메일입니다. 기존 계정의 이메일과 비밀번호로 로그인한 뒤 Google 계정 연결을 선택할 수 있습니다.'
                    : conflict === 'linked'
                      ? '이미 연결된 소셜 계정입니다. 로그인 화면에서 소셜 로그인을 선택해 주세요.'
                      : '가입 정보가 기존 계정과 겹칩니다. 기존 계정으로 로그인하거나 닉네임을 확인해 주세요.'}
                </p>
                <Link
                  to="/login"
                  state={conflict === 'email' ? { offerGoogleLink: true } : null}
                  replace
                  className="flex min-h-12 items-center justify-center rounded-lg bg-[var(--theme-strong,#16181D)] font-semibold text-white"
                >
                  {conflict === 'linked' ? '소셜 로그인으로 돌아가기' : '기존 계정으로 로그인'}
                </Link>
              </div>
            ) : (
              <div className="[&>button]:min-h-12">
                <Button type="submit" name={canSubmit ? 'default' : 'disabled'} disabled={!canSubmit}>
                  {submitting ? '가입 완료 중…' : '동의하고 가입 완료'}
                </Button>
                {submitting && (
                  <p role="status" className="mt-2 text-center text-sm text-[var(--theme-muted,#475569)]">
                    가입을 완료하고 있습니다.
                  </p>
                )}
              </div>
            )}
          </form>
        )}

        <Link
          to={conflict ? '/password/forgot' : '/login'}
          replace
          className="mt-6 block rounded-md text-center text-sm font-medium text-[var(--theme-muted,#475569)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--theme-focus,#2563eb)]"
        >
          {conflict ? '비밀번호 재설정' : '로그인으로 돌아가기'}
        </Link>
      </section>
    </div>
  )
}
