import { Fragment, lazy, Suspense, useEffect, useRef, useState, type Ref } from 'react'
import BrandLogo from '../common/BrandLogo'
import { CommonButtonLink } from '../common/CommonButton'
import './IntroPricing.css'

const ThreeLogoModel = lazy(() => import('./ThreeLogoModel'))

const plans = [
  { name: '무료 체험', price: 0, people: 2, analysis: '총 1시간' },
  { name: '크리에이터', price: 19_000, people: 2, analysis: '월 8시간' },
  { name: '팀 스타터', price: 49_000, people: 5, analysis: '월 25시간' },
  { name: '팀 스튜디오', price: 99_000, people: 10, analysis: '월 60시간' },
] as const

type FeatureStatus = true | false | 'limited'
type Feature = readonly [string, FeatureStatus, FeatureStatus, FeatureStatus, FeatureStatus]

const features: readonly Feature[] = [
  ['영상·음성 분석', true, true, true, true],
  ['채널 맞춤 분석', true, true, true, true],
  ['분석 근거 및 수정 제안', true, true, true, true],
  ['분석 이력', 'limited', true, true, true],
  ['일괄 분석', false, false, true, true],
  ['결과 공유', true, true, true, true],
  ['팀 피드백', true, true, true, true],
  ['영상 버전 관리', 'limited', true, true, true],
  ['검수 이력', false, false, true, true],
  ['승인 관리', false, false, false, true],
  ['세부 권한 관리', false, false, false, true],
]

const formatPrice = (price: number) => price ? `${price.toLocaleString('ko-KR')}원` : '무료'
const isCommonFeature = ([, ...statuses]: Feature) => statuses.every((status) => status === true)
const commonFeatures = features.filter(isCommonFeature)
const planFeatures = features.filter((feature) => !isCommonFeature(feature))
const pricingTitle = '필요한 만큼 분석하세요.'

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
          <PricingWords text="최대 2명까지, 총 1시간의 영상 분석을 무료로 체험할 수 있어요." className="intro-pricing__closing-word" />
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
                {commonFeatures.map(([label]) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
            </section>
          )}

          <ul className="intro-pricing__plans" aria-label="팀 요금제">
            {plans.map((plan, index) => {
              const included = planFeatures.filter(([, ...statuses]) => statuses[index] === true)
              const limited = planFeatures.filter(([, ...statuses]) => statuses[index] === 'limited')

              return (
                <li key={plan.name} className="intro-pricing__plan" data-featured={plan.name === '팀 스타터' || undefined}>
                  <h3>{plan.name}</h3>
                  <p className="intro-pricing__price">
                    <strong>{formatPrice(plan.price)}</strong>
                    {plan.price > 0 && <span>/ 월</span>}
                  </p>
                  <dl className="intro-pricing__usage">
                    <div><dt>최대 인원</dt><dd>{plan.people}명</dd></div>
                    <div><dt>분석 시간</dt><dd>{plan.analysis}</dd></div>
                  </dl>

                  {included.length > 0 && (
                    <div className="intro-pricing__plan-features">
                      <h4>추가 제공 기능</h4>
                      <ul>
                        {included.map(([label]) => (
                          <li key={label}><span className="intro-pricing__check" aria-hidden="true">✓</span>{label}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {limited.length > 0 && (
                    <div className="intro-pricing__plan-features">
                      <h4>이용 제한</h4>
                      <ul>
                        {limited.map(([label]) => (
                          <li key={label} className="intro-pricing__limited-feature">
                            {label}<span className="intro-pricing__limited">제한</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>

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
