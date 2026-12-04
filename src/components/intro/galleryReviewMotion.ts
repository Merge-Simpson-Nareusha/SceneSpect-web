import { getFullscreenGenieShape } from './genieFrame'

export function getGalleryReviewPan(review: HTMLElement, comment: HTMLElement) {
  const layout = comment.closest<HTMLElement>('.intro-review__layout')
  const bottom = (layout?.offsetTop ?? 0) + comment.offsetTop + comment.offsetHeight
  return `${Math.min(0, review.clientHeight - bottom - 16)}px`
}

export function addGalleryReviewMotion(
  timeline: GSAPTimeline,
  review: HTMLElement,
  hero: HTMLElement,
  pricingSection: HTMLElement | null,
) {
  const comments = review.querySelectorAll<HTMLElement>('[data-review-comment]')
  const lastComment = comments[comments.length - 1]
  const emphasis = review.querySelector<HTMLElement>('[data-review-emphasis]')
  const tagline = review.querySelector<HTMLElement>('[data-review-tagline]')
  const workspace = review.querySelector<HTMLElement>('[data-review-workspace]')
  const finalFrame = hero.querySelector<HTMLElement>('.intro-hero__final-frame')
  const gallery = hero.querySelector<HTMLElement>('.intro-hero__gallery-layout')
  const start = timeline.labels['gallery-settled'] + 0.03

  timeline.set(review, { visibility: 'visible' }, start)
  if (lastComment) {
    timeline
      .to(hero, {
        '--intro-review-pan': () => getGalleryReviewPan(review, lastComment),
        duration: 0.25, ease: 'power2.out',
      }, start)
      .fromTo(comments, { autoAlpha: 0, y: 6 }, {
        autoAlpha: 1, y: 0, duration: 0.13, stagger: 0.045, ease: 'power2.out', immediateRender: false,
      }, start)
  }
  if (lastComment && emphasis) {
    const [firstBubble, secondBubble] = emphasis.querySelectorAll<HTMLElement>('.intro-review__emphasis-bubble')
    const emphasisStart = start + 0.55
    timeline
      .fromTo(firstBubble, { autoAlpha: 0, y: 38 }, {
        autoAlpha: 1, y: 26, duration: 0.36, ease: 'power2.out', immediateRender: false,
      }, emphasisStart)
      .to([finalFrame, gallery, comments], {
        autoAlpha: 0, duration: 0.8, ease: 'sine.out',
      }, emphasisStart)
      .addLabel('review-emphasis-followup', emphasisStart + 0.48)
      .to(firstBubble, { y: 0, duration: 0.4, ease: 'sine.inOut' }, 'review-emphasis-followup')
      .fromTo(secondBubble, { autoAlpha: 0, y: 22 }, {
        autoAlpha: 1, y: 0, duration: 0.32, ease: 'sine.out', immediateRender: false,
      }, 'review-emphasis-followup+=0.06')
    if (tagline) {
      const taglineLines = tagline.querySelectorAll('[data-review-tagline-line]')
      timeline
        .set(taglineLines, { autoAlpha: 0, yPercent: 22, filter: 'blur(5px)' }, 0)
        .addLabel('review-emphasis-exit', emphasisStart + 1.28)
        .to([firstBubble, secondBubble], {
          autoAlpha: 0, y: -40, duration: 0.26, ease: 'sine.inOut',
        }, 'review-emphasis-exit')
        .addLabel('review-tagline-reveal', '>+=0.04')
        .set(tagline, { autoAlpha: 1 }, 'review-tagline-reveal')
        .to(taglineLines, {
          autoAlpha: 1, yPercent: 0, filter: 'blur(0px)',
          duration: 0.26, stagger: 0.1, ease: 'power2.out',
        }, 'review-tagline-reveal')
    }
  }
  // Keep the existing reading time before the workspace preview.
  timeline.to({}, { duration: 2.82 }, 'gallery-settled')
  if (tagline && workspace) {
    const workspaceComments = workspace.querySelectorAll('[data-workspace-comment]')
    timeline
      .to(tagline, { autoAlpha: 0, duration: 0.24, ease: 'sine.inOut' })
      .addLabel('review-workspace-reveal', '>+=0.05')
      .fromTo(workspace, { autoAlpha: 0, '--intro-review-workspace-offset': '14px' }, {
        autoAlpha: 1, '--intro-review-workspace-offset': '0px',
        duration: 0.28, ease: 'power2.out', immediateRender: false,
      }, 'review-workspace-reveal')
      .fromTo(workspaceComments, { autoAlpha: 0, y: 10 }, {
        autoAlpha: 1, y: 0, duration: 0.22, stagger: 0.22, ease: 'power2.out', immediateRender: false,
      }, 'review-workspace-reveal+=0.20')
      .to({}, { duration: 0.5 })

    const cursor = workspace.querySelector('[data-timeline-cursor]')
    const backdrop = workspace.querySelector('[data-timeline-backdrop]')
    const marker = workspace.querySelector<HTMLElement>('[data-timeline-preview-marker]')
    const preview = workspace.querySelector<HTMLElement>('[data-timeline-preview]')
    const previewText = preview?.firstElementChild
    const aiReview = workspace.querySelector<HTMLElement>('[data-workspace-ai]')
    const aiMarker = workspace.querySelector('[data-ai-timeline-marker]')
    if (cursor && backdrop && marker && preview && previewText && aiReview && aiMarker) {
      const collapsedScaleX = () => marker.offsetWidth / preview.offsetWidth
      const collapsedScaleY = () => marker.offsetHeight / preview.offsetHeight
      timeline
        .fromTo(cursor, { autoAlpha: 0, x: 72, y: 46 }, {
          autoAlpha: 1, x: 0, y: 0, duration: 0.5, ease: 'power2.out', immediateRender: false,
        })
        .addLabel('review-timeline-hover')
        .set(workspace, { '--intro-timeline-track-layer': 2 }, 'review-timeline-hover')
        .to(backdrop, { autoAlpha: 1, duration: 0.36, ease: 'sine.inOut' }, 'review-timeline-hover')
        .set(preview, { visibility: 'visible' }, 'review-timeline-hover')
        .to(marker, { autoAlpha: 0, duration: 0.12 }, 'review-timeline-hover')
        .fromTo(preview, {
          scaleX: collapsedScaleX,
          scaleY: collapsedScaleY,
        }, {
          scaleX: 1, scaleY: 1, duration: 0.36, ease: 'sine.inOut', immediateRender: true,
        }, 'review-timeline-hover')
        .to(previewText, { autoAlpha: 1, duration: 0.16, ease: 'sine.out' }, 'review-timeline-hover+=0.15')
        .to({}, { duration: 0.49 })
        .addLabel('review-timeline-leave', '>')
        .to(cursor, { autoAlpha: 0, x: 80, duration: 0.34, ease: 'sine.in' }, 'review-timeline-leave')
        .to(previewText, { autoAlpha: 0, duration: 0.14, ease: 'sine.in' }, 'review-timeline-leave')
        .to(preview, {
          scaleX: collapsedScaleX, scaleY: collapsedScaleY, duration: 0.34, ease: 'sine.inOut',
        }, 'review-timeline-leave')
        .to(backdrop, { autoAlpha: 0, duration: 0.34, ease: 'sine.inOut' }, 'review-timeline-leave')
        .to(marker, { autoAlpha: 1, duration: 0.09 }, 'review-timeline-leave+=0.25')
        .set(preview, { visibility: 'hidden' }, 'review-timeline-leave+=0.34')
        .set(workspace, { '--intro-timeline-track-layer': 0 }, 'review-timeline-leave+=0.34')
        .addLabel('review-ai-reveal', 'review-timeline-leave+=0.35')
        .to(aiReview, {
          autoAlpha: 1, gridTemplateRows: '1fr', duration: 0.36, ease: 'sine.inOut',
        }, 'review-ai-reveal')
        .fromTo(aiMarker, { autoAlpha: 0, scale: 0.65 }, {
          autoAlpha: 1, scale: 1, duration: 0.25, ease: 'power2.out', immediateRender: false,
        }, 'review-ai-reveal')
        .to({}, { duration: 0.58 })
        .addLabel('review-ai-focus', '>')
        .set(marker, { zIndex: 0 }, 'review-ai-focus')
        .to(aiReview, {
          scale: () => Number(getComputedStyle(aiReview).getPropertyValue('--intro-review-ai-focus-scale')),
          duration: 0.4, ease: 'sine.inOut',
        }, 'review-ai-focus')
        .to(backdrop, { autoAlpha: 1, duration: 0.4, ease: 'sine.inOut' }, 'review-ai-focus')
        .to({}, { duration: 0.5 })
        .addLabel('review-ai-settle', '>')
        .to(aiReview, { scale: 1, duration: 0.4, ease: 'sine.inOut' }, 'review-ai-settle')
        .to(backdrop, { autoAlpha: 0, duration: 0.4, ease: 'sine.inOut' }, 'review-ai-settle')
        .to({}, { duration: 0.4 })
    }

    const playerPreview = workspace.querySelector<HTMLElement>('[data-workspace-player-preview]')
    const studio = workspace.querySelector<HTMLElement>('[data-workspace-studio]')
    const reviewDetails = workspace.querySelectorAll('[data-workspace-player-timeline], [data-workspace-panel]')
    if (playerPreview && studio) {
      // Extend past the viewport clip to cover subpixel seams during the transform.
      const studioBleed = 1
      timeline
        .addLabel('review-player-expand')
        .to(reviewDetails, {
          autoAlpha: 0, duration: 0.32, ease: 'sine.inOut',
        }, 'review-player-expand')
        .set(studio, { zIndex: 3 }, 'review-player-expand')
        .to(studio, {
          width: () => workspace.clientWidth + studioBleed * 2,
          height: () => workspace.clientHeight + studioBleed * 2,
          x: () => workspace.getBoundingClientRect().left - playerPreview.getBoundingClientRect().left - studioBleed,
          y: () => workspace.getBoundingClientRect().top - playerPreview.getBoundingClientRect().top - studioBleed,
          borderRadius: 0,
          '--intro-review-studio-expanded': 1,
          duration: 0.65, ease: 'sine.inOut',
        }, 'review-player-expand')
        .to({}, { duration: 0.2 })
        .addLabel('review-monitor-approach')
        .to(studio, {
          '--intro-review-monitor-approach': 1, duration: 0.66, ease: 'sine.inOut',
        }, 'review-monitor-approach')
        .addLabel('review-tutorial-dock')
        .to({}, { duration: 0.24 })

      const display = studio.querySelector<HTMLElement>('.intro-review__workspace-display')
      const dock = display?.querySelector<HTMLElement>('.intro-review__tutorial-dock')
      const pricing = dock?.querySelector<HTMLElement>('[data-tutorial-pricing]')
      const panel = display?.querySelector<HTMLElement>('[data-workspace-window]')
      if (!display || !dock || !pricing || !panel) return

      const windowHeading = panel.querySelector<HTMLElement>('.intro-pricing__header--window')
      const pricingHeading = pricingSection?.querySelector<HTMLElement>('.intro-pricing__header')
      const renderHeading = () => {
        if (!windowHeading || !pricingHeading) return

        const screen = display.getBoundingClientRect()
        if (!screen.width || !display.offsetWidth) return

        // Match the page heading's position and cancel the monitor's scale to avoid a jump at the handoff.
        const heading = pricingHeading.getBoundingClientRect()
        const inverseScale = display.offsetWidth / screen.width
        const x = (heading.left - screen.left) * inverseScale
        const y = (heading.top - screen.top) * inverseScale
        windowHeading.style.width = `${heading.width}px`
        windowHeading.style.transform = `translate(${x}px, ${y}px) scale(${inverseScale})`
      }

      const windowMotion = { progress: 0 }
      const resetWindow = () => panel.style.removeProperty('clip-path')
      const renderWindow = () => {
        const { progress } = windowMotion
        if (progress === 0) {
          resetWindow()
          return
        }
        if (progress === 1) {
          panel.style.clipPath = 'none'
          return
        }

        const { clientWidth: width, clientHeight: height } = display
        if (!width || !height) return

        // The window starts at the coin icon in the display's coordinate system.
        const origin = {
          x: dock.offsetLeft + dock.clientLeft + pricing.offsetLeft + pricing.offsetWidth / 2,
          y: dock.offsetTop + dock.clientTop + pricing.offsetTop + pricing.offsetHeight / 2,
        }
        panel.style.clipPath = getFullscreenGenieShape(width, height, progress, origin).clipPath
      }

      const approachScale = 1.28
      const coverScale = () => Math.max(
        approachScale,
        workspace.clientWidth / display.clientWidth,
        workspace.clientHeight / display.clientHeight,
      ) * 1.025 // Leave room for the bezel around the screen opening.

      timeline
        .to({}, { duration: 0.34 })
        .addLabel('review-tutorial-zoom')
        .to(studio, {
          '--intro-review-monitor-zoom': approachScale, duration: 0.78, ease: 'sine.inOut',
        }, 'review-tutorial-zoom')
        .to(pricing, {
          '--intro-review-pricing-reveal': 1, duration: 0.14, ease: 'power2.out',
        }, 'review-tutorial-zoom')
        .addLabel('review-tutorial-window', 'review-tutorial-zoom+=0.17')
        .addLabel('review-tutorial-dock-exit', 'review-tutorial-window+=0.80')
        .set(panel, { visibility: 'visible' }, 'review-tutorial-window')
        .to(studio, {
          '--intro-review-window-shade': 0.2, duration: 0.46, ease: 'sine.inOut',
        }, 'review-tutorial-window')
        .to(windowMotion, {
          progress: 1, duration: 0.94, ease: 'none', onUpdate: renderWindow,
        }, 'review-tutorial-window')
        .to(studio, {
          '--intro-review-monitor-zoom': coverScale, duration: 0.6, ease: 'sine.inOut',
        }, 'review-tutorial-zoom+=0.78')
        .addLabel('review-tutorial-cover')
        .to({}, { duration: 0.18 })

      if (windowHeading && pricingHeading) {
        timeline
          .addLabel('review-tutorial-heading', 'review-tutorial-window+=0.82')
          .fromTo(windowHeading.querySelectorAll('.intro-pricing__preview-word'), { opacity: 0, y: 8, filter: 'blur(5px)' }, {
            opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.16, stagger: 0.045,
            ease: 'sine.out', immediateRender: false,
          }, 'review-tutorial-heading')
          .fromTo(windowHeading.querySelector('p'), { opacity: 0, y: 7 }, {
            opacity: 1, y: 0, duration: 0.20,
            ease: 'sine.out', immediateRender: false,
          }, 'review-tutorial-heading+=0.17')
      }

      return {
        render: renderWindow,
        renderHeading,
        dispose: () => {
          resetWindow()
          windowHeading?.style.removeProperty('width')
          windowHeading?.style.removeProperty('transform')
        },
      }
    }
  }
}
