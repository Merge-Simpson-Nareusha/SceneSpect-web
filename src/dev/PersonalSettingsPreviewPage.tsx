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

  return (
    <main>
      <PersonalSettingsView
        section={params.get('section') ?? undefined}
        user={sampleUser}
        links={previewLinks}
        homeHref="?preview=settings"
        onLogout={() => setMessage('샘플 계정으로 미리보기 중입니다.')}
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
