import {
  Fragment,
  Suspense,
  lazy,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ComponentProps,
} from 'react'
import { preload } from 'react-dom'
import { Navigate, useLocation } from 'react-router'
import NavigationHeader from '../components/layout/NavigationHeader'
import { SIGNED_IN_NAVIGATION_LINKS } from '../components/layout/navigationLinks'
import { SITE_SCROLL_REQUEST } from '../components/layout/siteScroll'
import BrandLogo from '../components/common/BrandLogo'
import { CommonButtonLink } from '../components/common/CommonButton'
import GalleryReviewComments from '../components/intro/GalleryReviewComments'
import IntroFooter from '../components/intro/IntroFooter'
import IntroPricing from '../components/intro/IntroPricing'
import type { ReviewTutorialStage } from '../components/intro/ReviewTutorialPlayer'
import { createEdgeGlow } from '../components/intro/edgeGlow'
import {
  addGalleryReviewMotion,
  getGalleryReviewPan,
} from '../components/intro/galleryReviewMotion'
import { createFullscreenGenieFrame, createGenieFrame } from '../components/intro/genieFrame'
import { installIntroPresentationCommands } from '../components/intro/introPresentation'
import { useNavigationAuth } from '../hooks/useNavigationAuth'
import { getPendingTeamInvitation, teamInvitationPath } from '../services/pendingTeamInvitation'
import overwatchFrames from '../assets/intro/overwatch-frames.webp'
import lolFrames from '../assets/intro/lol-frames.webp'
import koreaFrames from '../assets/intro/korea-frames.webp'
import guitarFrames from '../assets/intro/guitar-frames.webp'
import fireworksFrames from '../assets/intro/fireworks-frames.webp'
import catFrames from '../assets/intro/cat-frames.webp'
import dgswhFrames from '../assets/intro/dgswh-frames.webp'
import dgsweFrames from '../assets/intro/dgswe-frames.webp'
import bigVideo from '../assets/intro/big-call-of-duty.mp4'
import bigVideoPoster from '../assets/intro/big-call-of-duty-poster.jpg'
import galleryForest from '../assets/intro/gallery-forest-canopy.webp'
import galleryPath from '../assets/intro/gallery-winding-path.webp'
import galleryPortrait from '../assets/intro/gallery-monochrome-portrait.webp'
import galleryCloseup from '../assets/intro/gallery-monochrome-closeup.webp'
import heroWordmark from '../assets/logos/scenespect-logo-wordmark.svg'
import 'lenis/dist/lenis.css'
import './IntroPage.css'

const ThreeLogoModel = lazy(() => import('../components/intro/ThreeLogoModel'))

function IntroHeroModel(props: ComponentProps<typeof ThreeLogoModel>) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      // Let the hero paint once before requesting the WebGL bundle.
      frame = requestAnimationFrame(() => setReady(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const fallback = (
    <div className="intro-hero__model-fallback">
      <BrandLogo variant="symbol" width={248} decorative />
    </div>
  )
  return ready ? (
    <Suspense fallback={fallback}>
      <ThreeLogoModel {...props} />
    </Suspense>
  ) : fallback
}
const INTRO_LINKS = [
  { label: '서비스 소개', href: '#service' },
  { label: '가격안내', href: '#projects' },
  { label: '팀소개', href: '/about/team', showOnMobile: true },
]
const DARK_HEADLINE = ['모든 영상에,', '같은 기준은 없으니까.']
const DARK_DESCRIPTION =
  '사용자가 정의한 심의 규칙을 바탕으로 AI가 영상을 분석합니다. 규칙에 해당하는 구간을 표시하고, 심의 담당자의 검토와 판단을 지원합니다.'
const FRAME_PATHS = [
  { x: -0.23, rotation: -11, scale: 1.04, ratio: 4 / 3, frames: overwatchFrames },
  { x: 0.21, rotation: 10, scale: 1.06, ratio: 4 / 3, frames: koreaFrames },
  { x: -0.08, rotation: -5, scale: 0.97, ratio: 3 / 2, frames: dgswhFrames },
  { x: 0.28, rotation: 13, scale: 0.94, ratio: 10 / 9, frames: fireworksFrames },
  { x: -0.29, rotation: -14, scale: 0.98, ratio: 4 / 3, frames: guitarFrames },
  { x: 0.07, rotation: 5, scale: 0.95, ratio: 4 / 3, frames: lolFrames },
  { x: -0.24, rotation: -10, scale: 0.92, ratio: 10 / 9, frames: catFrames },
  { x: 0.24, rotation: 11, scale: 1.02, ratio: 3 / 2, frames: dgsweFrames },
]
const FRAME_INTERVAL = 0.13
const FRAME_TRAVEL_DURATION = 0.94
const FRAME_FADE_DURATION = 0.18
const FINAL_VIDEO_FPS = 20
const FINAL_VIDEO_FRAME_COUNT = 124
const FINAL_VIDEO_OPENING_FRAME = 17
const FINAL_VIDEO_ANALYSIS_FRAME = 48

function RevealText({ text }: { text: string }) {
  return text.split(' ').map((word, wordIndex) => (
    <Fragment key={wordIndex}>
      {wordIndex > 0 && ' '}
      <span className="intro-hero__reveal-word">
        {Array.from(word, (letter, letterIndex) => (
          <span key={letterIndex} className="intro-hero__reveal-letter">
            {letter}
          </span>
        ))}
      </span>
    </Fragment>
  ))
}

export default function IntroPage() {
  preload(heroWordmark, { as: 'image', fetchPriority: 'high' })

  const { user, ready, signOut } = useNavigationAuth()
  const { hash } = useLocation()

  if (!ready) return null
  if (user && hash !== '#service') {
    return (
      <Navigate
        to={getPendingTeamInvitation() ? teamInvitationPath : '/teams'}
        replace
        state={{ accountName: user.nickname }}
      />
    )
  }
  return <IntroExperience user={user} onLogout={signOut} />
}

function IntroExperience({
  user,
  onLogout,
}: {
  user: ReturnType<typeof useNavigationAuth>['user']
  onLogout: () => Promise<void>
}) {
  const sceneRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const copyRef = useRef<HTMLDivElement>(null)
  const darkCopyRef = useRef<HTMLDivElement>(null)
  const modelRef = useRef<HTMLDivElement>(null)
  const modelZoomRef = useRef<HTMLDivElement>(null)
  const brandRef = useRef<HTMLDivElement>(null)
  const shadeRef = useRef<HTMLDivElement>(null)
  const frameLayerRef = useRef<HTMLDivElement>(null)
  const galleryRef = useRef<HTMLDivElement>(null)
  const galleryReviewRef = useRef<HTMLDivElement>(null)
  const pricingRef = useRef<HTMLElement>(null)
  const finalFrameRef = useRef<HTMLDivElement>(null)
  const analysisEdgeRef = useRef<HTMLCanvasElement>(null)
  const analysisCopyRef = useRef<HTMLDivElement>(null)
  const scrollTurnRef = useRef<{ progress: number; direction: number; render?: () => void }>({
    progress: 0,
    direction: -1,
  })
  const [sceneMediaRequested, setSceneMediaRequested] = useState(false)
  const [modelPaused, setModelPaused] = useState(false)
  const [navHidden, setNavHidden] = useState(false)
  const [reviewTutorialStage, setReviewTutorialStage] = useState<ReviewTutorialStage>('inactive')

  useEffect(installIntroPresentationCommands, [])

  useEffect(() => {
    let previousScrollY = window.scrollY
    let hidden = previousScrollY > 80
    let mediaRequested = false
    const requestSceneMedia = (scrollY: number) => {
      if (mediaRequested || scrollY <= 0) return
      mediaRequested = true
      setSceneMediaRequested(true)
    }
    const initialVisibilityFrame = window.requestAnimationFrame(() => {
      setNavHidden(hidden)
      requestSceneMedia(window.scrollY)
    })

    const syncNavigationVisibility = () => {
      const currentScrollY = window.scrollY
      requestSceneMedia(currentScrollY)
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
    return () => {
      window.cancelAnimationFrame(initialVisibilityFrame)
      window.removeEventListener('scroll', syncNavigationVisibility)
    }
  }, [])

  useLayoutEffect(() => {
    let disposed = false
    let revertMedia: (() => void) | undefined
    const pricing = pricingRef.current

    void Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('lenis')]).then(
      ([gsapModule, scrollTriggerModule, lenisModule]) => {
        if (disposed) return

        const gsap = gsapModule.default
        const { ScrollTrigger } = scrollTriggerModule
        const Lenis = lenisModule.default
        gsap.registerPlugin(ScrollTrigger)
        if (pricing && window.location.hash === '#projects') {
          const top = window.scrollY + pricing.getBoundingClientRect().top
          window.scrollTo({ top, behavior: 'instant' })
        }
        const navigation = document.querySelector('.intro-nav')
        let modelIsPaused = false
        let tutorialStage: ReviewTutorialStage = 'inactive'
        const syncScene = (progress: number) => {
          const shouldPause = progress > 0.001
          if (shouldPause === modelIsPaused) return
          modelIsPaused = shouldPause
          setModelPaused(shouldPause)
        }
        const syncReviewTutorial = (stage: ReviewTutorialStage) => {
          if (disposed || stage === tutorialStage) return
          tutorialStage = stage
          setReviewTutorialStage(stage)
        }

        const media = gsap.matchMedia()
        revertMedia = () => media.revert()

        media.add('(prefers-reduced-motion: no-preference)', () => {
          const lenis = new Lenis({ autoRaf: false, anchors: true })
          const onSiteScroll = (event: WindowEventMap[typeof SITE_SCROLL_REQUEST]) => {
            event.preventDefault()
            lenis.scrollTo(event.detail, { immediate: true })
          }
          window.addEventListener(SITE_SCROLL_REQUEST, onSiteScroll)
          const gallery = galleryRef.current
          const galleryCards = gallery?.querySelectorAll('.intro-hero__gallery-card') ?? []
          const finalFrame = finalFrameRef.current
          const review = galleryReviewRef.current
          const tutorialStudio = review?.querySelector('[data-workspace-studio]')
          const hero = heroRef.current
          const analysisCopy = analysisCopyRef.current
          const edgeCanvas = analysisEdgeRef.current
          let edge: ReturnType<typeof createEdgeGlow>
          const edgeGlow = { opacity: 0, pulseProgress: 0 }
          const onScroll = () => ScrollTrigger.update()
          lenis.on('scroll', onScroll)
          gsap.ticker.lagSmoothing(0)

          const darkCopy = darkCopyRef.current
          const frameWord = heroRef.current?.querySelector('.intro-hero__frame-word')
          const frameGlyphs =
            frameWord?.querySelectorAll<HTMLElement>('.intro-hero__frame-glyph') ?? []
          const frameCaption =
            frameWord?.querySelector<HTMLElement>('.intro-hero__frame-caption') ?? null
          const frameCaptionText = frameCaption?.firstElementChild ?? null
          let captionContact = 0
          const measureCaption = () => {
            if (frameCaption)
              captionContact = frameCaption.offsetTop + frameCaption.offsetHeight * 1.2
          }
          const pushCaption = (videoTop: number) => {
            if (frameCaption)
              frameCaption.style.transform = `translateY(${Math.min(0, videoTop - captionContact)}px)`
          }
          measureCaption()

          const frameLayer = frameLayerRef.current
          const fullscreenFrame = finalFrame
            ? createFullscreenGenieFrame(finalFrame, FINAL_VIDEO_FPS, pushCaption)
            : undefined
          const frames = frameLayer
            ? Array.from(
                frameLayer.querySelectorAll<HTMLDivElement>('.intro-hero__frame'),
                (frame, index) => createGenieFrame(frame, frameLayer, FRAME_PATHS[index]),
              )
            : []
          const headlineLetters = darkCopy?.querySelectorAll('h2 .intro-hero__reveal-letter') ?? []
          const descriptionLetters =
            darkCopy?.querySelectorAll('p .intro-hero__reveal-letter') ?? []
          const headlineHidden = { opacity: 0, yPercent: 32, filter: 'blur(3px)' }
          const descriptionHidden = { opacity: 0, yPercent: -24, filter: 'blur(3px)' }
          const letterDuration = 0.16
          const headlineStagger = 0.34
          const descriptionStagger = 0.46
          const revealLetterDuration = 0.14
          const revealStagger = 0.28
          const halfTurnDuration = letterDuration + descriptionStagger
          const renderLogoTurn = () => scrollTurnRef.current.render?.()
          let framesPreloaded = false
          let finalVideoPreloaded = false
          let reviewWindow: ReturnType<typeof addGalleryReviewMotion>
          const syncIntroTimeline = (timeline: GSAPTimeline) => {
            const time = timeline.time()
            navigation?.toggleAttribute(
              'data-analysis-theme',
              time >= 0.24 && time < timeline.labels['gallery-theme'],
            )
            const covered = time >= timeline.labels['review-tutorial-cover']
            pricing?.toggleAttribute('data-visible', covered)
            if (time >= timeline.labels['review-tutorial-heading'] && !covered) reviewWindow?.renderHeading()
            tutorialStudio?.toggleAttribute(
              'data-tutorial-zoom',
              time >= timeline.labels['review-tutorial-zoom'] && !covered,
            )
            tutorialStudio?.toggleAttribute(
              'data-tutorial-dock-exiting',
              time >= timeline.labels['review-tutorial-dock-exit'],
            )
            const dockStart = timeline.labels['review-tutorial-dock']
            const approaching = time >= timeline.labels['review-monitor-approach'] && time < dockStart
            syncReviewTutorial(time >= dockStart && !covered ? 'active' : approaching ? 'approaching' : 'inactive')
          }
          const syncScrollProgress = ({ progress }: { progress: number }) => {
            syncScene(progress)
            if (!framesPreloaded && progress >= 0.06) {
              framesPreloaded = true
              frames.forEach((frame) => frame.preload?.())
              // Prepare the shader ahead of the review scene without blocking the opening hero.
              if (edgeCanvas) edge = createEdgeGlow(edgeCanvas, finalFrame?.querySelector('video') ?? null)
            }
            if (!finalVideoPreloaded && progress >= 0.4) {
              finalVideoPreloaded = true
              fullscreenFrame?.preload()
            }
          }
          const timeline = gsap.timeline({
            scrollTrigger: {
              trigger: sceneRef.current,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.8,
              invalidateOnRefresh: true,
              onUpdate: syncScrollProgress,
              onRefresh: (self) => {
                syncScrollProgress(self)
                frames.forEach((frame) => frame.refresh())
                measureCaption()
                fullscreenFrame?.refresh()
                reviewWindow?.render()
                if (self.animation) syncIntroTimeline(self.animation as GSAPTimeline)
              },
            },
          })

          timeline
            .set(headlineLetters, { ...headlineHidden }, 0)
            .set(descriptionLetters, { ...descriptionHidden }, 0)
            .set(frameGlyphs, { xPercent: -50, yPercent: -50 }, 0)
            .to(copyRef.current, { xPercent: -135, autoAlpha: 0, ease: 'none', duration: 0.35 }, 0)
            .to(brandRef.current, { xPercent: 135, autoAlpha: 0, ease: 'none', duration: 0.35 }, 0)
            .to(modelZoomRef.current, { scale: 1.1, ease: 'none', duration: 0.35 }, 0)
            .to(shadeRef.current, { autoAlpha: 0.9, ease: 'none', duration: 0.35 }, 0)
            .addLabel('copy-reveal', 0.29)
            .set(darkCopy, { autoAlpha: 1 }, 'copy-reveal')
            .to(
              headlineLetters,
              {
                opacity: 1,
                yPercent: 0,
                filter: 'blur(0px)',
                clearProps: 'filter',
                duration: revealLetterDuration,
                stagger: { amount: revealStagger, from: 'end' },
                ease: 'power2.out',
              },
              'copy-reveal',
            )
            .to(
              descriptionLetters,
              {
                opacity: 1,
                yPercent: 0,
                filter: 'blur(0px)',
                clearProps: 'filter',
                duration: revealLetterDuration,
                stagger: { amount: revealStagger, from: 'start' },
                ease: 'power2.out',
              },
              'copy-reveal',
            )
            .addLabel('logo-turn', 0.35)
            .addLabel('logo-return', `logo-turn+=${halfTurnDuration}`)
            .addLabel('copy-exit', 'logo-return+=0.12')
            .to(
              scrollTurnRef.current,
              {
                progress: 1,
                ease: 'none',
                duration: halfTurnDuration * 2,
                onUpdate: renderLogoTurn,
              },
              'logo-turn',
            )
            .addLabel('analysis')
            .to(
              headlineLetters,
              {
                ...headlineHidden,
                duration: letterDuration,
                stagger: { amount: headlineStagger, from: 'start' },
                ease: 'power2.in',
              },
              'copy-exit',
            )
            .to(
              descriptionLetters,
              {
                ...descriptionHidden,
                duration: letterDuration,
                stagger: { amount: descriptionStagger, from: 'end' },
                ease: 'power2.in',
              },
              'copy-exit',
            )
            .set(darkCopy, { autoAlpha: 0 }, `copy-exit+=${halfTurnDuration}`)
            .to(
              modelZoomRef.current,
              { scale: 0.78, ease: 'power2.out', duration: 0.3 },
              'analysis',
            )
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
              {
                autoAlpha: 1,
                backgroundColor: '#100e0d',
                '--intro-edge-ambient': 0.4,
                duration: 0.49,
              },
              'analysis+=0.06',
            )
            .addLabel('frame-release', `copy-exit+=${halfTurnDuration}`)

          const lolFrameIndex = FRAME_PATHS.findIndex(({ frames }) => frames === lolFrames)
          frameGlyphs.forEach((glyph, index) => {
            const isFirst = index === 0
            const offset = isFirst ? 0 : lolFrameIndex * FRAME_INTERVAL
            const launch = `frame-release+=${offset}`
            const movement = {
              ease: 'power1.inOut',
              duration: isFirst ? 0.86 : 0.64,
              immediateRender: false,
            }
            timeline
              .fromTo(
                glyph,
                {
                  x: () => (frameWord?.clientWidth ?? 0) / 2 - glyph.offsetLeft,
                  y: () =>
                    (frameWord?.clientHeight ?? 0) - glyph.offsetTop + glyph.offsetHeight / 2,
                },
                { ...movement, x: 0, y: 0 },
                launch,
              )
              .fromTo(
                glyph.firstElementChild,
                { scaleX: 0.45, scaleY: 1.24, rotationX: -30, skewX: isFirst ? 12 : -12 },
                { ...movement, scaleX: 1, scaleY: 1, rotationX: 0, skewX: 0 },
                launch,
              )
              .to(glyph, { autoAlpha: 1, duration: 0.3, ease: 'power2.out' }, launch)
          })

          frames.forEach(({ element, motion, render }, index) => {
            const offset = index * FRAME_INTERVAL
            const launch = `frame-release+=${offset}`
            const fadeOut = `frame-release+=${offset + FRAME_TRAVEL_DURATION - FRAME_FADE_DURATION}`
            timeline
              .to(element, { autoAlpha: 1, duration: 0.1, ease: 'power2.out' }, launch)
              .fromTo(
                motion,
                { progress: 0 },
                {
                  progress: 1,
                  duration: FRAME_TRAVEL_DURATION,
                  ease: 'none',
                  immediateRender: false,
                  onUpdate: render,
                },
                launch,
              )
              .to(
                element,
                { autoAlpha: 0, duration: FRAME_FADE_DURATION, ease: 'sine.in' },
                fadeOut,
              )
          })

          const fullscreenDuration = 1.18
          const analysisApproachDuration = 0.3 / 1.1
          const analysisPulseDuration = 0.57
          const analysisHoldDuration = 0.58
          const edgeGlowDuration = 0.49
          const edgeFadeDuration = 0.14
          const galleryTransitionDuration = 0.95
          timeline
            .addLabel('frame-caption-reveal', '+=0.08')
            .to(
              frameGlyphs,
              { autoAlpha: 0, duration: 0.16, ease: 'sine.inOut' },
              'frame-caption-reveal',
            )
            .fromTo(
              frameCaptionText,
              { autoAlpha: 0, yPercent: 22, filter: 'blur(5px)' },
              {
                autoAlpha: 1,
                yPercent: 0,
                filter: 'blur(0px)',
                duration: 0.26,
                ease: 'power2.out',
                immediateRender: false,
              },
              'frame-caption-reveal+=0.06',
            )
            .addLabel('final-frame-release', 'frame-caption-reveal+=0.60')
            .addLabel('final-frame-open', `final-frame-release+=${fullscreenDuration}`)
            .addLabel('analysis-edge-reveal', `final-frame-open+=${analysisApproachDuration}`)
            .addLabel('analysis-pulse-start', 'analysis-edge-reveal+=0.06')
            .addLabel('analysis-pulse-end', `analysis-pulse-start+=${analysisPulseDuration}`)
            .addLabel('analysis-edge-fade', `analysis-pulse-end+=${analysisHoldDuration}`)
            .addLabel('final-video-resume', `analysis-edge-fade+=${edgeFadeDuration}`)
            .addLabel('gallery-theme', 'final-video-resume+=0.42')
            .addLabel('gallery-settled', `final-video-resume+=${galleryTransitionDuration}`)

          if (fullscreenFrame) {
            timeline
              .to(
                fullscreenFrame.motion,
                {
                  progress: 1,
                  duration: fullscreenDuration,
                  ease: 'none',
                  onUpdate: fullscreenFrame.render,
                },
                'final-frame-release',
              )
              .to(
                fullscreenFrame.motion,
                {
                  videoProgress: (FINAL_VIDEO_OPENING_FRAME + 0.5) / FINAL_VIDEO_FRAME_COUNT,
                  duration: fullscreenDuration,
                  ease: 'none',
                  onUpdate: fullscreenFrame.seekVideo,
                },
                'final-frame-release',
              )
              .to(
                fullscreenFrame.motion,
                {
                  videoProgress: (FINAL_VIDEO_ANALYSIS_FRAME + 0.5) / FINAL_VIDEO_FRAME_COUNT,
                  duration: analysisApproachDuration,
                  ease: 'none',
                  onUpdate: fullscreenFrame.seekVideo,
                },
                'final-frame-open',
              )
              .to(
                fullscreenFrame.motion,
                {
                  videoProgress: 1,
                  duration: galleryTransitionDuration,
                  ease: 'none',
                  onUpdate: fullscreenFrame.seekVideo,
                },
                'final-video-resume',
              )
          }

          timeline
            .to(
              edgeGlow,
              { pulseProgress: 1, ease: 'none', duration: analysisPulseDuration },
              'analysis-pulse-start',
            )
            .to(
              edgeGlow,
              { opacity: 1, ease: 'sine.inOut', duration: edgeGlowDuration },
              'analysis-edge-reveal',
            )
            .to(
              edgeGlow,
              { opacity: 0, ease: 'sine.inOut', duration: edgeFadeDuration },
              'analysis-edge-fade',
            )

          if (analysisCopy) {
            timeline
              .fromTo(
                analysisCopy,
                { autoAlpha: 0, y: 10 },
                { autoAlpha: 1, y: 0, ease: 'power2.out', duration: 0.14, immediateRender: false },
                'analysis-pulse-end',
              )
              .to(
                analysisCopy,
                { autoAlpha: 0, ease: 'sine.inOut', duration: edgeFadeDuration },
                'analysis-edge-fade',
              )
          }

          timeline
            .set(gallery, { autoAlpha: 1 }, 'final-video-resume')
            .to(
              heroRef.current,
              {
                '--intro-gallery-progress': 1,
                duration: galleryTransitionDuration,
                ease: 'power2.inOut',
              },
              'final-video-resume',
            )
            .fromTo(
              galleryCards,
              { autoAlpha: 0, x: (index: number) => (index < 2 ? '-100vw' : '100vw') },
              {
                autoAlpha: 1,
                x: '0vw',
                duration: 0.52,
                stagger: 0.095,
                ease: 'power3.out',
                immediateRender: false,
              },
              'final-video-resume+=0.14',
            )

          if (review && hero) reviewWindow = addGalleryReviewMotion(timeline, review, hero, pricing)

          timeline.eventCallback('onUpdate', () => syncIntroTimeline(timeline))
          syncIntroTimeline(timeline)

          const pricingContent = pricing?.querySelector('.intro-pricing__content')
          const pricingStage = pricing?.querySelector('.intro-pricing__stage')
          const closing = pricing?.querySelector('.intro-pricing__closing')
          const closingModel = closing?.querySelector('.intro-pricing__closing-model')
          const closingButton = closing?.querySelector('.intro-pricing__closing-button')
          let closingMotion: GSAPTimeline | undefined
          if (pricingContent && pricingStage && closing && closingModel && closingButton) {
            const closingWords = closing.querySelectorAll('.intro-pricing__closing-word')
            gsap.set(closingModel, { autoAlpha: 0, y: 24, scale: 0.92 })
            gsap.set(closingWords, { opacity: 0, y: 8, filter: 'blur(6px)' })
            gsap.set(closingButton, { autoAlpha: 0, y: 12 })
            closingMotion = gsap.timeline({
              scrollTrigger: {
                trigger: pricingStage,
                start: 'bottom bottom',
                end: () => `+=${Math.round(window.innerHeight * 1.05)}`,
                pin: true,
                scrub: 0.65,
              },
            })
            closingMotion
              .addLabel('closing-reveal', 0.4)
              .to(pricingContent, { autoAlpha: 0, filter: 'blur(12px)', duration: 0.54, ease: 'sine.inOut' }, 'closing-reveal')
              .to(closingModel, {
                autoAlpha: 1, y: 0, scale: 1, duration: 0.42, ease: 'sine.out',
              }, 'closing-reveal+=0.39')
              .to(closingWords, {
                opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.25,
                stagger: 0.035, ease: 'sine.out',
              }, 'closing-reveal+=0.58')
              .to(closingButton, { autoAlpha: 1, y: 0, duration: 0.22, ease: 'sine.out' }, '-=0.09')
          }

          const tick = (time: number) => {
            lenis.raf(time * 1000)
            edge?.render(time, edgeGlow.opacity, edgeGlow.pulseProgress, lenis.progress)
          }
          gsap.ticker.add(tick)

          return () => {
            timeline.scrollTrigger?.kill()
            timeline.kill()
            closingMotion?.scrollTrigger?.kill()
            closingMotion?.kill()
            syncReviewTutorial('inactive')
            navigation?.removeAttribute('data-analysis-theme')
            pricing?.removeAttribute('data-visible')
            tutorialStudio?.removeAttribute('data-tutorial-zoom')
            tutorialStudio?.removeAttribute('data-tutorial-dock-exiting')
            lenis.off('scroll', onScroll)
            window.removeEventListener(SITE_SCROLL_REQUEST, onSiteScroll)
            gsap.ticker.remove(tick)
            edge?.dispose()
            frames.forEach((frame) => frame.dispose?.())
            fullscreenFrame?.dispose()
            reviewWindow?.dispose()
            frameCaption?.style.removeProperty('transform')
            gsap.ticker.lagSmoothing(500, 33)
            lenis.destroy()
          }
        })

        media.add('(prefers-reduced-motion: reduce)', () => {
          const hero = heroRef.current
          const review = galleryReviewRef.current
          const tutorialStudio = review?.querySelector('[data-workspace-studio]')
          const lastComment = review?.querySelector<HTMLElement>('[data-review-comment]:last-child')
          const syncStaticAnalysis = ({ progress: scrollProgress }: { progress: number }) => {
            syncScene(scrollProgress)
            const tutorialProgress = scrollProgress / 0.88
            const covered = tutorialProgress >= 1.1
            const approaching = tutorialProgress >= 0.95 && tutorialProgress < 0.97
            syncReviewTutorial(tutorialProgress >= 0.97 && !covered ? 'active' : approaching ? 'approaching' : 'inactive')
            tutorialStudio?.toggleAttribute('data-tutorial-zoom', tutorialProgress >= 1.04 && !covered)
            const progress = Math.min(tutorialProgress / 0.78, 1)
            const active = progress >= 0.39
            const galleryVisible = progress >= 0.68
            const reviewStage =
              progress >= 0.93
                ? 'workspace'
                : progress >= 0.86
                  ? 'tagline'
                  : progress >= 0.78
                    ? 'emphasis'
                    : null
            hero?.toggleAttribute('data-static-analysis', active)
            hero?.toggleAttribute('data-static-final-frame', progress >= 0.57)
            hero?.toggleAttribute('data-static-gallery', galleryVisible)
            hero?.toggleAttribute('data-static-timeline-preview', progress >= 0.95 && progress < 0.975)
            hero?.toggleAttribute('data-static-review-ai', progress >= 0.975)
            hero?.toggleAttribute('data-static-review-ai-focus', progress >= 0.985 && progress < 0.995)
            hero?.toggleAttribute('data-static-review-preview-expanded', tutorialProgress >= 0.85)
            hero?.toggleAttribute('data-static-review-monitor-close', tutorialProgress >= 0.95)
            hero?.toggleAttribute('data-static-review-window', covered)
            if (reviewStage) hero?.setAttribute('data-static-review-stage', reviewStage)
            else hero?.removeAttribute('data-static-review-stage')
            if (galleryVisible && !reviewStage && review && lastComment) {
              hero?.style.setProperty(
                '--intro-review-pan',
                getGalleryReviewPan(review, lastComment),
              )
            } else {
              hero?.style.removeProperty('--intro-review-pan')
            }
            navigation?.toggleAttribute('data-analysis-theme', active && !galleryVisible)
            pricing?.toggleAttribute('data-visible', covered)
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
            syncReviewTutorial('inactive')
            hero?.removeAttribute('data-static-analysis')
            hero?.removeAttribute('data-static-final-frame')
            hero?.removeAttribute('data-static-gallery')
            hero?.removeAttribute('data-static-timeline-preview')
            hero?.removeAttribute('data-static-review-ai')
            hero?.removeAttribute('data-static-review-ai-focus')
            hero?.removeAttribute('data-static-review-preview-expanded')
            hero?.removeAttribute('data-static-review-monitor-close')
            hero?.removeAttribute('data-static-review-window')
            hero?.removeAttribute('data-static-review-stage')
            tutorialStudio?.removeAttribute('data-tutorial-zoom')
            hero?.style.removeProperty('--intro-review-pan')
            navigation?.removeAttribute('data-analysis-theme')
            pricing?.removeAttribute('data-visible')
          }
        })
      },
    )

    return () => {
      disposed = true
      revertMedia?.()
    }
  }, [])

  return (
    <div className="intro-shell min-h-svh bg-white text-[#16181d]">
      <NavigationHeader
        analysisTheme
        className={`intro-nav ${navHidden ? 'pointer-events-none translate-y-[calc(-100%_-_1px)] focus-within:translate-y-0' : 'translate-y-0'}`}
        {...(user
          ? {
              auth: 'signedIn' as const,
              userName: user.nickname,
              email: user.email,
              avatarUrl: user.avatarUrl,
              onLogout,
            }
          : { auth: 'guest' as const, loginHref: '/login', signupHref: '/signup' })}
        homeHref="/"
        links={user ? SIGNED_IN_NAVIGATION_LINKS : INTRO_LINKS}
      />
      <main aria-label="소개 페이지">
        <div ref={sceneRef} id="service" className="intro-page">
          <section ref={heroRef} className="intro-hero" aria-labelledby="intro-hero-title">
            <div ref={shadeRef} className="intro-hero__shade" aria-hidden="true" />
            <div className="intro-hero__frame-word" aria-hidden="true">
              <span className="intro-hero__frame-glyph">
                <span>어</span>
              </span>
              <span className="intro-hero__frame-glyph">
                <span>떤</span>
              </span>
              <span className="intro-hero__frame-caption">
                <span>영상이든</span>
              </span>
            </div>
            <div ref={frameLayerRef} className="intro-hero__frames" aria-hidden="true">
              {FRAME_PATHS.map((path) => (
                <div
                  key={path.frames}
                  className="intro-hero__frame"
                  style={
                    {
                      '--intro-frame-scale': path.scale,
                      '--intro-frame-ratio': path.ratio,
                    } as CSSProperties
                  }
                >
                  <canvas className="intro-hero__frame-image" width={0} height={0} />
                </div>
              ))}
            </div>
            <div ref={galleryRef} className="intro-hero__gallery" aria-hidden="true">
              <div className="intro-hero__gallery-layout">
                <div className="intro-hero__gallery-column">
                  <div className="intro-hero__gallery-card">
                    <img
                      src={sceneMediaRequested ? galleryForest : undefined}
                      alt=""
                      decoding="async"
                    />
                  </div>
                  <div className="intro-hero__gallery-card">
                    <img
                      src={sceneMediaRequested ? galleryPath : undefined}
                      alt=""
                      decoding="async"
                      style={{ objectPosition: 'center 72%' }}
                    />
                  </div>
                </div>
                <div className="intro-hero__gallery-column">
                  <div className="intro-hero__gallery-card">
                    <img
                      src={sceneMediaRequested ? galleryPortrait : undefined}
                      alt=""
                      decoding="async"
                      style={{ objectPosition: 'center 38%' }}
                    />
                  </div>
                  <div className="intro-hero__gallery-card">
                    <img
                      src={sceneMediaRequested ? galleryCloseup : undefined}
                      alt=""
                      decoding="async"
                    />
                  </div>
                </div>
              </div>
            </div>
            <div ref={finalFrameRef} className="intro-hero__final-frame" aria-hidden="true">
              <div className="intro-hero__final-crop">
                <video
                  className="intro-hero__final-video"
                  src={bigVideo}
                  poster={sceneMediaRequested ? bigVideoPoster : undefined}
                  preload="none"
                  muted
                  playsInline
                />
              </div>
            </div>
            <GalleryReviewComments
              ref={galleryReviewRef}
              tutorialStage={reviewTutorialStage}
              sceneMediaRequested={sceneMediaRequested}
            />
            <canvas ref={analysisEdgeRef} className="intro-hero__analysis-edge" aria-hidden="true" />
            <div ref={analysisCopyRef} className="intro-hero__analysis-copy">
              <h2>AI가 분석해 주니까</h2>
              <p>
                설정한 심의 기준에 따라
                <br />
                검토가 필요한 장면을 타임라인에 표시합니다
              </p>
            </div>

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
                  <IntroHeroModel paused={modelPaused} scrollTurnRef={scrollTurnRef} />
                </div>
              </div>

              <div ref={brandRef} className="intro-hero__brand">
                <BrandLogo variant="wordmark" width={430} />
                <CommonButtonLink
                  variant="ctaDark"
                  href={user ? '/teams' : '/login'}
                  className="intro-hero__login"
                >
                  {user ? '내 팀으로 가기' : '로그인 하러가기'}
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
                  <span aria-hidden="true">
                    <RevealText text={DARK_DESCRIPTION} />
                  </span>
                </p>
              </div>
            </div>
          </section>
        </div>
        <IntroPricing ref={pricingRef} isAuthenticated={Boolean(user)} />
      </main>
      <IntroFooter />
    </div>
  )
}
