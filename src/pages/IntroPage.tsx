import { Fragment, Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import NavigationHeader from '../components/layout/NavigationHeader'
import BrandLogo from '../components/common/BrandLogo'
import { CommonButtonLink } from '../components/common/CommonButton'
import { createEdgeGlow } from '../components/intro/edgeGlow'
import { getCurrentUser } from '../services/auth'
import 'lenis/dist/lenis.css'
import './IntroPage.css'

const ThreeLogoModel = lazy(() => import('../components/intro/ThreeLogoModel'))
const DARK_HEADLINE = ['모든 영상에,', '같은 기준은 없으니까.']
const DARK_DESCRIPTION = '사용자가 정의한 심의 규칙을 바탕으로 AI가 영상을 분석합니다. 규칙에 해당하는 구간을 표시하고, 심의 담당자의 검토와 판단을 지원합니다.'

function RevealText({ text }: { text: string }) {
  return text.split(' ').map((word, wordIndex) => (
    <Fragment key={wordIndex}>
      {wordIndex > 0 && ' '}
      <span className="intro-hero__reveal-word">
        {Array.from(word, (letter, letterIndex) => (
          <span key={letterIndex} className="intro-hero__reveal-letter">{letter}</span>
        ))}
      </span>
    </Fragment>
  ))
}

export default function IntroPage() {
  const navigate = useNavigate()
  const sceneRef = useRef<HTMLElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const copyRef = useRef<HTMLDivElement>(null)
  const darkCopyRef = useRef<HTMLDivElement>(null)
  const modelRef = useRef<HTMLDivElement>(null)
  const modelZoomRef = useRef<HTMLDivElement>(null)
  const brandRef = useRef<HTMLDivElement>(null)
  const shadeRef = useRef<HTMLDivElement>(null)
  const analysisEdgeRef = useRef<HTMLCanvasElement>(null)
  const scrollTurnRef = useRef<{ progress: number; direction: number; render?: () => void }>({
    progress: 0,
    direction: -1,
  })
  const [modelPaused, setModelPaused] = useState(false)
  const [navHidden, setNavHidden] = useState(false)

  useEffect(() => {
    let active = true

    void getCurrentUser()
      .then(() => {
        if (active) navigate('/teams', { replace: true })
      })
      .catch(() => {
        // 소개 페이지는 공개 화면이므로 인증 확인에 실패하면 그대로 보여줍니다.
      })

    return () => {
      active = false
    }
  }, [navigate])

  useEffect(() => {
    let previousScrollY = window.scrollY
    let hidden = previousScrollY > 80
    setNavHidden(hidden)

    const syncNavigationVisibility = () => {
      const currentScrollY = window.scrollY
      let nextHidden = hidden

      if (currentScrollY <= 80) nextHidden = false
      else if (currentScrollY > previousScrollY + 1) nextHidden = true
      else if (currentScrollY < previousScrollY - 1) nextHidden = false

      if (nextHidden !== hidden) {
        hidden = nextHidden
        setNavHidden(nextHidden)
      }
      previousScrollY = currentScrollY
    }

    window.addEventListener('scroll', syncNavigationVisibility, { passive: true })
    return () => window.removeEventListener('scroll', syncNavigationVisibility)
  }, [])

  useLayoutEffect(() => {
    let disposed = false
    let revertMedia: (() => void) | undefined

    void Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
      import('lenis'),
    ]).then(([gsapModule, scrollTriggerModule, lenisModule]) => {
      if (disposed) return

      const gsap = gsapModule.default
      const { ScrollTrigger } = scrollTriggerModule
      const Lenis = lenisModule.default
      gsap.registerPlugin(ScrollTrigger)
      let modelIsPaused = false
      const syncScene = (progress: number) => {
        const shouldPause = progress > 0.001
        if (shouldPause === modelIsPaused) return
        modelIsPaused = shouldPause
        setModelPaused(shouldPause)
      }

      const media = gsap.matchMedia()
      revertMedia = () => media.revert()

      media.add('(prefers-reduced-motion: no-preference)', () => {
        const lenis = new Lenis({ autoRaf: false, anchors: true })
        const edge = analysisEdgeRef.current ? createEdgeGlow(analysisEdgeRef.current) : undefined
        const edgeGlow = { opacity: 0 }
        const onScroll = () => ScrollTrigger.update()
        lenis.on('scroll', onScroll)
        gsap.ticker.lagSmoothing(0)

        const darkCopy = darkCopyRef.current
        const headlineLetters = darkCopy?.querySelectorAll('h2 .intro-hero__reveal-letter') ?? []
        const descriptionLetters = darkCopy?.querySelectorAll('p .intro-hero__reveal-letter') ?? []
        const headlineHidden = { opacity: 0, yPercent: 32, filter: 'blur(3px)' }
        const descriptionHidden = { opacity: 0, yPercent: -24, filter: 'blur(3px)' }
        const letterDuration = 0.16
        const headlineStagger = 0.34
        const descriptionStagger = 0.46
        const turnDuration = letterDuration + descriptionStagger
        const renderLogoTurn = () => scrollTurnRef.current.render?.()
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: sceneRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.8,
            invalidateOnRefresh: true,
            onUpdate: (self) => syncScene(self.progress),
            onRefresh: (self) => syncScene(self.progress),
          },
        })

        timeline
          .set(headlineLetters, { ...headlineHidden }, 0)
          .set(descriptionLetters, { ...descriptionHidden }, 0)
          .to(copyRef.current, { xPercent: -135, autoAlpha: 0, ease: 'none', duration: 0.35 }, 0)
          .to(brandRef.current, { xPercent: 135, autoAlpha: 0, ease: 'none', duration: 0.35 }, 0)
          .to(modelZoomRef.current, { scale: 1.1, ease: 'none', duration: 0.35 }, 0)
          .to(shadeRef.current, { autoAlpha: 0.9, ease: 'none', duration: 0.35 }, 0)
          .addLabel('logo-turn', 0.35)
          .set(darkCopy, { autoAlpha: 1 }, 'logo-turn')
          .to(
            headlineLetters,
            {
              opacity: 1,
              yPercent: 0,
              filter: 'blur(0px)',
              clearProps: 'filter',
              duration: letterDuration,
              stagger: { amount: headlineStagger, from: 'end' },
              ease: 'power2.out',
            },
            'logo-turn',
          )
          .to(
            descriptionLetters,
            {
              opacity: 1,
              yPercent: 0,
              filter: 'blur(0px)',
              clearProps: 'filter',
              duration: letterDuration,
              stagger: { amount: descriptionStagger, from: 'start' },
              ease: 'power2.out',
            },
            'logo-turn',
          )
          .to(
            scrollTurnRef.current,
            { progress: 0.5, ease: 'none', duration: turnDuration, onUpdate: renderLogoTurn },
            'logo-turn',
          )
          .addLabel('logo-return', '+=0.18')
          .to(
            headlineLetters,
            {
              ...headlineHidden,
              duration: letterDuration,
              stagger: { amount: headlineStagger, from: 'start' },
              ease: 'power2.in',
            },
            'logo-return',
          )
          .to(
            descriptionLetters,
            {
              ...descriptionHidden,
              duration: letterDuration,
              stagger: { amount: descriptionStagger, from: 'end' },
              ease: 'power2.in',
            },
            'logo-return',
          )
          .to(
            scrollTurnRef.current,
            { progress: 1, ease: 'none', duration: turnDuration, onUpdate: renderLogoTurn },
            'logo-return',
          )
          .addLabel('analysis')
          .set(darkCopy, { autoAlpha: 0 }, 'analysis')
          .to(
            '.intro-nav',
            {
              backgroundColor: 'rgba(255, 255, 255, 0)',
              color: '#fff',
              backdropFilter: 'blur(0px)',
              ease: 'none',
              duration: 0.49,
            },
            'analysis+=0.06',
          )
          .to(
            '.intro-nav img',
            { filter: 'grayscale(1) brightness(0) invert(1)', ease: 'none', duration: 0.49 },
            'analysis+=0.06',
          )
          .to(
            '.intro-nav__action',
            {
              color: '#fff',
              backgroundColor: 'rgba(0, 0, 0, 0)',
              borderColor: 'rgba(255, 255, 255, 0.42)',
              ease: 'none',
              duration: 0.49,
            },
            'analysis+=0.06',
          )
          .to(modelZoomRef.current, { scale: 0.78, ease: 'power2.out', duration: 0.3 }, 'analysis')
          .fromTo(
            modelRef.current,
            { filter: 'grayscale(0)' },
            {
              filter: 'grayscale(1)',
              opacity: 0.3,
              ease: 'sine.inOut',
              duration: 0.32,
              immediateRender: false,
            },
            'analysis+=0.06',
          )
          .to(
            shadeRef.current,
            { autoAlpha: 1, backgroundColor: '#100e0d', '--intro-edge-ambient': 0.4, duration: 0.49 },
            'analysis+=0.06',
          )
          .to(edgeGlow, { opacity: 1, ease: 'sine.inOut', duration: 0.49 }, 'analysis+=0.06')

        const tick = (time: number) => {
          lenis.raf(time * 1000)
          edge?.render(time, edgeGlow.opacity)
        }
        gsap.ticker.add(tick)

        return () => {
          timeline.scrollTrigger?.kill()
          timeline.kill()
          lenis.off('scroll', onScroll)
          gsap.ticker.remove(tick)
          edge?.dispose()
          gsap.ticker.lagSmoothing(500, 33)
          lenis.destroy()
        }
      })

      media.add('(prefers-reduced-motion: reduce)', () => {
        const hero = heroRef.current
        const navigation = document.querySelector('.intro-nav')
        const syncStaticAnalysis = ({ progress }: { progress: number }) => {
          syncScene(progress)
          const active = progress >= 0.55
          hero?.toggleAttribute('data-static-analysis', active)
          navigation?.toggleAttribute('data-analysis-theme', active)
        }
        const trigger = ScrollTrigger.create({
          trigger: sceneRef.current,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: syncStaticAnalysis,
          onRefresh: syncStaticAnalysis,
        })
        syncStaticAnalysis(trigger)

        return () => {
          trigger.kill()
          hero?.removeAttribute('data-static-analysis')
          navigation?.removeAttribute('data-analysis-theme')
        }
      })
    })

    return () => {
      disposed = true
      revertMedia?.()
    }
  }, [])

  return (
    <div className="min-h-svh bg-white text-[#16181d]">
      <NavigationHeader
        analysisTheme
        className={`intro-nav ${navHidden ? '-translate-y-full pointer-events-none focus-within:translate-y-0' : 'translate-y-0'}`}
        auth="guest"
        homeHref="/"
        links={[
          { label: '서비스', href: '#service' },
          { label: '프로젝트 소개', href: '#projects' },
          { label: '팀 소개', href: '#team' },
        ]}
        loginHref="/login"
        signupHref="/signup"
      />
      <main ref={sceneRef} id="service" aria-label="소개 페이지" className="intro-page">
        <section ref={heroRef} className="intro-hero" aria-labelledby="intro-hero-title">
          <div ref={shadeRef} className="intro-hero__shade" aria-hidden="true" />
          <canvas ref={analysisEdgeRef} className="intro-hero__analysis-edge" aria-hidden="true" />

          <div className="intro-hero__layout">
            <div ref={copyRef} className="intro-hero__copy">
              <h1 id="intro-hero-title">
                한 장면이
                <br />
                영상을 바꾼다
              </h1>
            </div>

            <div ref={modelRef} className="intro-hero__model" aria-hidden="true">
              <div ref={modelZoomRef} className="intro-hero__model-zoom">
                <Suspense
                  fallback={
                    <div className="intro-hero__model-fallback">
                      <BrandLogo variant="symbol" width={248} decorative />
                    </div>
                  }
                >
                  <ThreeLogoModel paused={modelPaused} scrollTurnRef={scrollTurnRef} />
                </Suspense>
              </div>
            </div>

            <div ref={brandRef} className="intro-hero__brand">
              <BrandLogo variant="wordmark" width={430} />
              <CommonButtonLink variant="ctaDark" href="/login" className="intro-hero__login">
                로그인 하러가기
              </CommonButtonLink>
            </div>

            <div ref={darkCopyRef} className="intro-hero__dark-copy">
              <h2>
                <span className="sr-only">{DARK_HEADLINE.join(' ')}</span>
                <span aria-hidden="true">
                  <RevealText text={DARK_HEADLINE[0]} />
                  <br />
                  <RevealText text={DARK_HEADLINE[1]} />
                </span>
              </h2>
              <p>
                <span className="sr-only">{DARK_DESCRIPTION}</span>
                <span aria-hidden="true"><RevealText text={DARK_DESCRIPTION} /></span>
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
