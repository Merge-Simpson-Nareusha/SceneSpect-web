import { useState } from 'react'
import { BrowserRouter, useSearchParams } from 'react-router'
import { PersonalSettingsView } from '../pages/PersonalSettingsPage'

const previewLinks = {
  account: '?preview=personal-settings',
  profile: '?preview=personal-settings&section=profile',
  display: '?preview=personal-settings&section=display',
  service: '?preview=personal-settings&section=service',
}

const sampleUser = {
  nickname: '사용자 이름',
  username: 'username',
  email: 'example@example.com',
}

function PreviewContent() {
  const [params] = useSearchParams()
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
        homeHref="?preview=settings"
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
