import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import scenespectLogo from '../assets/logos/scenespect-logo-full.svg'
import Button from '../components/auth/Button'

export default function SignupCodePage() {
  const { hash, pathname } = useLocation()
  const navigate = useNavigate()
  const [code] = useState(() => {
    const value = hash.slice(1)
    return /^\d{6}$/.test(value) ? value : ''
  })
  const [message, setMessage] = useState('')
  const codeField = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (hash) navigate(pathname, { replace: true })
  }, [hash, navigate, pathname])

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setMessage('인증 코드를 복사했습니다. 가입 화면에 붙여넣어 주세요.')
    } catch {
      codeField.current?.select()
      setMessage('코드가 선택되었습니다. 직접 복사해 주세요.')
    }
  }

  return (
    <section className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-5 px-6 py-10 text-[#16181d]">
      <img src={scenespectLogo} alt="SceneSpect" className="w-36" />
      <h1 className="text-2xl font-semibold">이메일 인증 코드</h1>
      {code ? (
        <>
          <input
            ref={codeField}
            aria-label="인증 코드"
            readOnly
            value={code}
            className="w-full rounded-lg bg-[#eff6ff] px-4 py-5 text-center text-3xl font-bold tracking-[0.18em] text-[#2563eb]"
          />
          <Button onClick={copyCode}>복사</Button>
          <p role="status" className="min-h-5 text-sm text-[#475569]">
            {message}
          </p>
        </>
      ) : (
        <p role="status" className="text-sm text-[#475569]">
          인증 메일에서 복사 버튼을 다시 눌러 주세요.
        </p>
      )}
    </section>
  )
}
