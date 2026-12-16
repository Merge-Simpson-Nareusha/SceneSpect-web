import { useState } from 'react'
import { BrowserRouter, useSearchParams } from 'react-router'
import { PersonalSettingsView } from '../pages/PersonalSettingsPage'

function settingsHref(params: URLSearchParams, section?: string) {
  const next = new URLSearchParams(params)
  if (section) next.set('section', section)
  else next.delete('section')
  return `?${next}`
}

const sampleUser = {
  nickname: '사용자 이름',
  username: 'username',
  email: 'example@example.com',
}

function PreviewContent() {
  const [params] = useSearchParams()
  const previewLinks = {
    account: settingsHref(params),
    profile: settingsHref(params, 'profile'),
    display: settingsHref(params, 'display'),
    service: settingsHref(params, 'service'),
  }
  const [message, setMessage] = useState('')
  const [withdrawn, setWithdrawn] = useState(false)
  const [withdrawalFailed, setWithdrawalFailed] = useState(false)

  const previewWithdrawal = async () => {
    if (params.has('withdrawalError') && !withdrawalFailed) {
      setWithdrawalFailed(true)
      throw new Error('회원탈퇴 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.')
    }
    setWithdrawn(true)
    setMessage('미리보기에서 회원탈퇴를 완료했습니다.')
  }

  return (
    <main>
      <PersonalSettingsView
        section={params.get('section') ?? undefined}
        user={withdrawn ? null : sampleUser}
        links={previewLinks}
        homeHref={params.get('theme') === 'dark' ? '?preview=settings&theme=dark' : '?preview=settings'}
        onOpenTutorial={() => {
          const query = new URLSearchParams({ preview: 'pages' })
          if (params.get('theme') === 'dark') query.set('theme', 'dark')
          window.location.assign(`?${query}#/teams?tutorial=1`)
        }}
        onLogout={() => setMessage('샘플 계정으로 미리보기 중입니다.')}
        onWithdrawAccount={previewWithdrawal}
      />
      <div role="status" className="fixed right-5 bottom-5 z-20">
        {message && (
          <div className="flex items-center gap-4 rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-sm">
            {message}
            <button type="button" className="text-[#2864e9]" onClick={() => setMessage('')}>
              닫기
            </button>
          </div>
        )}
      </div>
    </main>
  )
}

export default function PersonalSettingsPreviewPage() {
  return (
    <BrowserRouter>
      <PreviewContent />
    </BrowserRouter>
  )
}
