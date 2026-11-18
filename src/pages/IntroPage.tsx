import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import NavigationHeader from '../components/layout/NavigationHeader'
import BrandLogo from '../components/common/BrandLogo'
import { CommonButtonLink } from '../components/common/CommonButton'
import { createEdgeGlow, type EdgeLighting } from '../components/intro/edgeGlow'
import type { FistsPointer, FistsScrollControl } from '../components/intro/FistsModel'
import { getCurrentUser } from '../services/auth'
import 'lenis/dist/lenis.css'
import './IntroPage.css'

const ThreeLogoModel = lazy(() => import('../components/intro/ThreeLogoModel'))
const IntroFists = lazy(() => import('../components/intro/IntroFists'))

export default function IntroPage() {
  const navigate = useNavigate()
  const sceneRef = useRef<HTMLElement>(null)
  const copyRef = useRef<HTMLDivElement>(null)
  const modelRef = useRef<HTMLDivElement>(null)
  const modelZoomRef = useRef<HTMLDivElement>(null)
  const brandRef = useRef<HTMLDivElement>(null)
  const shadeRef = useRef<HTMLDivElement>(null)
  const fistsRef = useRef<HTMLDivElement>(null)
  const fistsScrollRef = useRef<FistsScrollControl>({ progress: 0 })
  const fistsPointerRef = useRef<FistsPointer>({ x: 0, y: 0, active: false })
  const setFistsRenderer = useCallback((render: (() => void) | undefined) => {
    fistsScrollRef.current.render = render
  }, [])
  const analysisEdgeRef = useRef<HTMLCanvasElement>(null)
  const edgeLightingRef = useRef<EdgeLighting | null>(null)
  const scrollTurnRef = useRef<{ progress: number; direction: number; render?: () => void }>({
    progress: 0,
    direction: -1,
  })
  const [modelPaused, setModelPaused] = useState(false)
  const [navHidden, setNavHidden] = useState(false)
  const [showFistsCanvas, setShowFistsCanvas] = useState(false)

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
      const fists = fistsScrollRef.current
      const setFistsProgress = (progress: FistsScrollControl['progress'], updateScene = false) => {
        if (fists.progress === progress && !updateScene) return
        fists.progress = progress
        fists.render?.()
      }
      let modelIsPaused = false
      let fistsRequested = false
      const syncScene = (progress: number) => {
        if (progress > 0.24 && !fistsRequested) {
          fistsRequested = true
          setShowFistsCanvas(true)
        }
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
        edgeLightingRef.current = edge?.lighting ?? null
        const edgeGlow = { opacity: 0 }
        const onScroll = () => ScrollTrigger.update()
        lenis.on('scroll', onScroll)
        gsap.ticker.lagSmoothing(0)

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
          .to(copyRef.current, { xPercent: -135, autoAlpha: 0, ease: 'none', duration: 0.35 }, 0)
          .to(brandRef.current, { xPercent: 135, autoAlpha: 0, ease: 'none', duration: 0.35 }, 0)
          .to(modelZoomRef.current, { scale: 1.1, ease: 'none', duration: 0.35 }, 0)
          .to(shadeRef.current, { autoAlpha: 0.9, ease: 'none', duration: 0.35 }, 0)
          .to(
            scrollTurnRef.current,
            {
              progress: 1,
              ease: 'none',
              duration: 0.65,
              onUpdate: () => scrollTurnRef.current.render?.(),
            },
            0.35,
          )
          .addLabel('analysis')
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
          .set(fistsRef.current, { autoAlpha: 1 }, 'analysis')
          .addLabel('fists', 'analysis+=0.24')
          .set(fistsRef.current, { autoAlpha: 0 }, 'analysis+=1.89')

        const fistsStart = timeline.labels.fists
        const timelineDuration = timeline.duration()
        const fistsDuration = timelineDuration - fistsStart
        const tick = (time: number) => {
          lenis.raf(time * 1000)
          edge?.render(time, edgeGlow.opacity)
          // Scroll drives the entry and exit while the active scene updates its idle motion and lighting.
          const scrollTime = (timeline.scrollTrigger?.progress ?? 0) * timelineDuration
          const progress = Math.min(1, Math.max(0, (scrollTime - fistsStart) / fistsDuration))
          setFistsProgress(progress, progress > 0 && progress < 1)
        }
        gsap.ticker.add(tick)

        return () => {
          timeline.scrollTrigger?.kill()
          timeline.kill()
          lenis.off('scroll', onScroll)
          gsap.ticker.remove(tick)
          edge?.dispose()
          edgeLightingRef.current = null
          gsap.ticker.lagSmoothing(500, 33)
          lenis.destroy()
          setFistsProgress(0)
        }
      })

      media.add('(prefers-reduced-motion: reduce)', () => {
        const hero = fistsRef.current?.parentElement
        const navigation = document.querySelector('.intro-nav')
        const syncStaticAnalysis = ({ progress }: { progress: number }) => {
          syncScene(progress)
          const active = progress >= 0.55
          hero?.toggleAttribute('data-static-analysis', active)
          navigation?.toggleAttribute('data-analysis-theme', active)
          setFistsProgress(active ? 'detection' : 0)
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
          setFistsProgress(0)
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
        <section
          className="intro-hero"
          aria-labelledby="intro-hero-title"
          onPointerMove={(event) => {
            if (event.pointerType !== 'mouse') return
            const bounds = event.currentTarget.getBoundingClientRect()
            if (bounds.width === 0 || bounds.height === 0) return

            fistsPointerRef.current.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
            fistsPointerRef.current.y = 1 - ((event.clientY - bounds.top) / bounds.height) * 2
            fistsPointerRef.current.active = true
          }}
          onPointerLeave={() => {
            fistsPointerRef.current.active = false
          }}
        >
          <div ref={shadeRef} className="intro-hero__shade" aria-hidden="true" />
          <div ref={fistsRef} className="intro-hero__fists">
            {showFistsCanvas && (
              <Suspense fallback={null}>
                <IntroFists
                  edgeLightingRef={edgeLightingRef}
                  pointerRef={fistsPointerRef}
                  scrollControl={fistsScrollRef}
                  onRenderReady={setFistsRenderer}
                />
              </Suspense>
            )}
          </div>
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
          </div>
        </section>
      </main>
    </div>
  )
}
