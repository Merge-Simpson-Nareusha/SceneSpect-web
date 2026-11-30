export function getGalleryReviewPan(review: HTMLElement, comment: HTMLElement) {
  const layout = comment.closest<HTMLElement>('.intro-review__layout')
  const bottom = (layout?.offsetTop ?? 0) + comment.offsetTop + comment.offsetHeight
  return `${Math.min(0, review.clientHeight - bottom - 16)}px`
}

export function addGalleryReviewMotion(timeline: GSAPTimeline, review: HTMLElement, hero: HTMLElement) {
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
      .fromTo(workspace, { autoAlpha: 0, y: 14 }, {
        autoAlpha: 1, y: 0, duration: 0.28, ease: 'power2.out', immediateRender: false,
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
  }
}
