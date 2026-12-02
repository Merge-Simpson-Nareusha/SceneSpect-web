import { useEffect, useRef, useState } from 'react'
import { getSignupTerms } from '../../services/auth'
import BrandLogo from '../common/BrandLogo'
import { commonStyles } from '../common/styles'
import { attachWordmarkDissolve } from './wordmarkDissolve'
import './IntroFooter.css'

const SUPPORT_EMAIL = 'help@sspect.live'
const GITHUB_URL = 'https://github.com/Merge-Simpson-Nareusha'
const POLICY_TITLES = { service: '이용약관', privacy: '개인정보 처리방침' }
type Policy = keyof typeof POLICY_TITLES
type DocumentState = { status: 'loading' | 'missing' | 'error' } | { status: 'ready'; content: string }

export default function IntroFooter() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const wordmarkRef = useRef<HTMLDivElement>(null)
  const [policy, setPolicy] = useState<Policy | null>(null)
  const [documentState, setDocument] = useState<DocumentState>({ status: 'loading' })

  useEffect(() => {
    if (wordmarkRef.current) return attachWordmarkDissolve(wordmarkRef.current)
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!policy || !dialog) return
    if (!dialog.open) dialog.showModal()

    let active = true
    void getSignupTerms().then(
      ({ terms }) => {
        if (!active) return
        const term = terms.find((entry) => policy === 'service'
          ? entry.code === 'service'
          : entry.title.replace(/\s/g, '').includes('개인정보처리방침'))
        setDocument(term?.content.trim() ? { status: 'ready', content: term.content } : { status: 'missing' })
      },
      () => {
        if (active) setDocument({ status: 'error' })
      },
    )
    return () => { active = false }
  }, [policy])

  return (
    <footer className="intro-footer" aria-label="SceneSpect">
      <div className="intro-footer__top">
        <div className="intro-footer__info">
          <BrandLogo variant="fullOnDark" width={200} />
          <p className="intro-footer__summary">
            AI로 영상 검토를 더 효율적으로.
            <br />
            팀의 의견을 타임라인에 기록하고 공유하세요.
          </p>
          <div className="intro-footer__legal">
            <small>© 2026 SceneSpect</small>
            <address>대구광역시 달성군 구지읍 창리로 11길 93</address>
          </div>
        </div>
        <nav className="intro-footer__links" aria-label="문의 및 정책">
          <a href={`mailto:${SUPPORT_EMAIL}`} className={commonStyles.focus}>문의 {SUPPORT_EMAIL}</a>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" className={commonStyles.focus}>
            GitHub <span aria-hidden="true">↗</span>
          </a>
          {(Object.keys(POLICY_TITLES) as Policy[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-haspopup="dialog"
              className={commonStyles.focus}
              onClick={() => {
                setDocument({ status: 'loading' })
                setPolicy(key)
              }}
            >
              {POLICY_TITLES[key]}
            </button>
          ))}
        </nav>
      </div>
      <div ref={wordmarkRef} className="intro-footer__wordmark" aria-hidden="true">
        <div className="intro-footer__wordmark-text"><p>SCENE SPECT</p></div>
        <canvas className="intro-footer__wordmark-particles" />
      </div>
      <dialog
        ref={dialogRef}
        className="intro-footer__dialog"
        aria-labelledby="intro-footer-policy-title"
        onClose={() => setPolicy(null)}
        data-lenis-prevent
      >
        <div className="intro-footer__dialog-header">
          <h2 id="intro-footer-policy-title">{policy && POLICY_TITLES[policy]}</h2>
          <form method="dialog">
            <button className={commonStyles.focus}>닫기</button>
          </form>
        </div>
        <div aria-live="polite">
          {documentState.status === 'loading' && <p>문서를 불러오는 중입니다.</p>}
          {documentState.status === 'ready' && <p className="intro-footer__document">{documentState.content}</p>}
          {documentState.status === 'missing' && (
            <p>원문은 <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>으로 문의해 주세요.</p>
          )}
          {documentState.status === 'error' && <p>문서를 불러오지 못했습니다. 잠시 후 다시 열어 주세요.</p>}
        </div>
      </dialog>
    </footer>
  )
}
