import { Link, useLocation } from 'react-router'

export default function OAuthErrorPage() {
  const { search } = useLocation()
  const params = new URLSearchParams(search)
  const reason = params.get('error') ?? params.get('reason') ?? ''
  const message =
    reason === 'access_denied' || reason === 'user_cancelled'
      ? '소셜 로그인을 취소했습니다.'
      : '소셜 인증을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.'

  return (
    <main className="flex min-h-svh items-center justify-center px-6 text-center text-[var(--theme-text,#16181d)]">
      <section className="w-full max-w-md">
        <h1 className="text-2xl font-semibold">소셜 인증 실패</h1>
        <p role="alert" className="mt-4 text-sm text-[var(--theme-muted,#64748b)]">
          {message}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/login"
            className="rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white"
          >
            로그인
          </Link>
          <Link
            to="/signup"
            className="rounded-lg border border-[var(--theme-control-border,#cbd5e1)] px-5 py-3 text-sm font-semibold"
          >
            회원가입
          </Link>
        </div>
      </section>
    </main>
  )
}
