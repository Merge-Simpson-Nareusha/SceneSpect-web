import { Fragment, lazy, Suspense, useEffect, useRef, useState, type Ref } from 'react'
import BrandLogo from '../common/BrandLogo'
import { CommonButtonLink } from '../common/CommonButton'
import './IntroPricing.css'

const ThreeLogoModel = lazy(() => import('./ThreeLogoModel'))

const plans = [
  { name: 'FREE', audience: '서비스 체험', price: 0, people: 1, storage: '50GB', analysis: '총 1시간', features: ['기본 이슈 등록', '분석 결과 공유'] },
  { name: 'CREATOR', audience: '개인 크리에이터', price: 9_900, people: 1, storage: '500GB', analysis: '월 8시간', features: ['분석 이력', '영상 버전 관리'] },
  { name: 'STARTER', audience: '소규모 제작팀', price: 29_900, people: 5, storage: '2TB', analysis: '월 25시간', features: ['팀 워크스페이스', '팀 피드백', '일괄 분석'] },
  { name: 'STUDIO', audience: '전문 제작팀', price: 99_000, people: 10, storage: '무제한', analysis: '월 60시간', features: ['승인 관리', '세부 권한 관리'] },
] as const

const commonFeatures = [
  '영상·음성 분석',
  '채널 맞춤 분석',
  '분석 근거 및 수정 제안',
  '결과 공유',
  '팀 피드백',
]

const formatPrice = (price: number) => price ? `${price.toLocaleString('ko-KR')}원` : '무료'
const pricingTitle = '필요한 만큼 분석하세요.'
const comparisonFeatures = [...new Set<string>(plans.flatMap((plan) => [...plan.features]))]
  .filter((feature) => !commonFeatures.includes(feature))

function PlanComparison() {
  const dialogRef = useRef<HTMLDialogElement>(null)

  return (
    <>
      <div className="intro-pricing__compare-action">
        <button
          type="button"
          className="intro-pricing__compare-button"
          aria-haspopup="dialog"
          onClick={() => dialogRef.current?.showModal()}
        >
          요금제 비교하기
        </button>
      </div>
      <dialog
        ref={dialogRef}
        className="intro-pricing__compare-dialog"
        aria-labelledby="intro-pricing-compare-title"
        data-lenis-prevent
        onClick={(event) => {
          if (event.target !== event.currentTarget) return
          const bounds = event.currentTarget.getBoundingClientRect()
          if (event.clientX < bounds.left || event.clientX > bounds.right ||
              event.clientY < bounds.top || event.clientY > bounds.bottom) {
            event.currentTarget.close()
          }
        }}
      >
        <header className="intro-pricing__compare-header">
          <h2 id="intro-pricing-compare-title">요금제 비교</h2>
          <form method="dialog">
            <button type="submit" className="intro-pricing__compare-close">닫기</button>
          </form>
        </header>
        <div className="intro-pricing__compare-scroll" role="region" aria-label="요금제 비교표" tabIndex={0} data-lenis-prevent>
          <table>
            <thead>
              <tr>
                <th scope="col">항목</th>
                {plans.map((plan) => <th scope="col" key={plan.name}>{plan.name}</th>)}
              </tr>
            </thead>
            <tbody>
              <tr><th scope="row">월 요금</th>{plans.map((plan) => <td key={plan.name}>{formatPrice(plan.price)}</td>)}</tr>
              <tr><th scope="row">최대 인원</th>{plans.map((plan) => <td key={plan.name}>{plan.people}명</td>)}</tr>
              <tr><th scope="row">저장공간</th>{plans.map((plan) => <td key={plan.name}>{plan.storage}</td>)}</tr>
              <tr><th scope="row">분석 시간</th>{plans.map((plan) => <td key={plan.name}>{plan.analysis}</td>)}</tr>
              {commonFeatures.map((feature) => (
                <tr key={feature}>
                  <th scope="row">{feature}</th>
                  {plans.map((plan) => <td key={plan.name}><span className="intro-pricing__check" aria-label="포함">✓</span></td>)}
                </tr>
              ))}
              {comparisonFeatures.map((feature) => (
                <tr key={feature}>
                  <th scope="row">{feature}</th>
                  {plans.map((plan) => {
                    const listed = (plan.features as readonly string[]).includes(feature)
                    return <td key={plan.name}>{listed ? <span className="intro-pricing__check" aria-label="주요 제공 기능">✓</span> : <span aria-label="별도 표기 없음">—</span>}</td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="intro-pricing__compare-note">— 는 요금제 카드에 별도로 표기되지 않은 기능입니다.</p>
      </dialog>
    </>
  )
}

function PricingWords({ text, className }: { text: string; className: string }) {
  return text.split(' ').map((word, index) => (
    <Fragment key={index}>
      {index > 0 && ' '}
      <span className={className}>{word}</span>
    </Fragment>
  ))
}

export function IntroPricingHeading({ preview = false }: { preview?: boolean }) {
  return (
    <header className={`intro-pricing__header${preview ? ' intro-pricing__header--window' : ''}`}>
      <h2 id={preview ? undefined : 'intro-pricing-title'}>
        {preview ? <PricingWords text={pricingTitle} className="intro-pricing__preview-word" /> : pricingTitle}
      </h2>
      <p className="intro-pricing__description">팀 규모와 분석량에 맞는 요금제를 비교해 보세요.</p>
    </header>
  )
}

function IntroPricingClosing({ isAuthenticated }: { isAuthenticated: boolean }) {
  const modelRef = useRef<HTMLDivElement>(null)
  const turnRef = useRef({ progress: 0, direction: 1 })
  const [modelNearby, setModelNearby] = useState(false)

  useEffect(() => {
    const model = modelRef.current
    if (!model) return

    const observer = new IntersectionObserver(([entry]) => setModelNearby(entry.isIntersecting), {
      rootMargin: '200px 0px',
    })
    observer.observe(model)
    return () => observer.disconnect()
  }, [])

  const fallback = <BrandLogo variant="symbol" width={150} decorative />

  return (
    <section className="intro-pricing__closing" aria-labelledby="intro-pricing-closing-title">
      <div className="intro-pricing__closing-copy">
        <h3 id="intro-pricing-closing-title">
          <span className="intro-pricing__closing-lead">
            <PricingWords text="다음 영상," className="intro-pricing__closing-word" />
          </span>{' '}
          <span className="intro-pricing__closing-brand intro-pricing__closing-word"><BrandLogo />로</span>{' '}
          <span className="intro-pricing__closing-phrase">
            <PricingWords text="검토해 보세요." className="intro-pricing__closing-word" />
          </span>
        </h3>
        <p>
          <PricingWords text="1명이 총 1시간의 영상 분석을 무료로 체험할 수 있어요." className="intro-pricing__closing-word" />
        </p>
        <CommonButtonLink
          href={isAuthenticated ? '/teams' : '/signup'}
          variant="ctaDark"
          className="intro-pricing__closing-button"
        >
          {isAuthenticated ? '내 팀으로 가기' : '무료로 시작하기'}
        </CommonButtonLink>
      </div>
      <div ref={modelRef} className="intro-pricing__closing-model" aria-hidden="true">
        {modelNearby ? (
          <Suspense fallback={fallback}>
            <ThreeLogoModel scrollTurnRef={turnRef} />
          </Suspense>
        ) : fallback}
      </div>
    </section>
  )
}

export default function IntroPricing({
  ref,
  isAuthenticated = false,
}: {
  ref: Ref<HTMLElement>
  isAuthenticated?: boolean
}) {
  return (
    <section ref={ref} id="projects" className="intro-pricing" aria-labelledby="intro-pricing-title">
      <div className="intro-pricing__stage">
        <div className="intro-pricing__content">
          <IntroPricingHeading />

          {commonFeatures.length > 0 && (
            <section className="intro-pricing__common" aria-labelledby="intro-pricing-common-title">
              <h3 id="intro-pricing-common-title">모든 요금제에 포함</h3>
              <ul>
                {commonFeatures.map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
            </section>
          )}

          <ul className="intro-pricing__plans" aria-label="팀 요금제">
            {plans.map((plan) => (
              <li key={plan.name} className="intro-pricing__plan" data-featured={plan.name === 'CREATOR' || plan.name === 'STARTER' || undefined}>
                <h3>{plan.name}</h3>
                <p className="intro-pricing__audience">{plan.audience}</p>
                <p className="intro-pricing__price">
                  <strong>{formatPrice(plan.price)}</strong>
                  <span>{plan.price > 0 ? '/ 월' : '무료 체험'}</span>
                </p>
                <dl className="intro-pricing__usage">
                  <div><dt>최대 인원</dt><dd>{plan.people}명</dd></div>
                  <div><dt>저장공간</dt><dd>{plan.storage}</dd></div>
                  <div><dt>분석 시간</dt><dd>{plan.analysis}</dd></div>
                </dl>
                <div className="intro-pricing__plan-features">
                  <h4>주요 제공 기능</h4>
                  <ul>
                    {plan.features.map((label) => (
                      <li key={label}><span className="intro-pricing__check" aria-hidden="true">✓</span>{label}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
          <PlanComparison />
          <p className="intro-pricing__audience">포트폴리오 요금제 제안 · 출시 가격 확정 아님</p>

          <div className="intro-pricing__details">
            <section className="intro-pricing__detail" aria-labelledby="intro-pricing-extra-analysis">
              <h3 id="intro-pricing-extra-analysis">추가 분석</h3>
              <p>시간당 <strong>{formatPrice(3_000)}</strong></p>
            </section>
            <section className="intro-pricing__detail" aria-labelledby="intro-pricing-business">
              <h3 id="intro-pricing-business">기업·MCN</h3>
              <div>
                <dl className="intro-pricing__business-terms">
                  <div><dt>요금</dt><dd>별도 문의</dd></div>
                  <div><dt>최대 인원</dt><dd>협의</dd></div>
                  <div><dt>분석 시간</dt><dd>협의</dd></div>
                </dl>
                <p className="intro-pricing__business-features">대량 분석, 맞춤 기능, API 연동 등</p>
              </div>
            </section>
          </div>
        </div>
        <IntroPricingClosing isAuthenticated={isAuthenticated} />
      </div>
    </section>
  )
}
