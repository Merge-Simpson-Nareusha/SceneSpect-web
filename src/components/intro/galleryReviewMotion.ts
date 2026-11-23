export function getGalleryReviewPan(review: HTMLElement, comment: HTMLElement) {
  const bottom = (comment.parentElement?.offsetTop ?? 0) + comment.offsetTop + comment.offsetHeight
  return `${Math.min(0, review.clientHeight - bottom - 16)}px`
}

export function addGalleryReviewMotion(timeline: GSAPTimeline, review: HTMLElement, hero: HTMLElement) {
  const rail = review.querySelector('[data-review-rail]')
  const markers = review.querySelectorAll('[data-review-marker]')
  const comments = review.querySelectorAll<HTMLElement>('[data-review-comment]')
  const start = timeline.labels['gallery-settled'] + 0.04
  const markerReveal = 0.22
  const commentReveal = 0.19

  timeline
    .set(review, { visibility: 'visible' }, start)
    .to(rail, { autoAlpha: 1, duration: 0.16 }, start)
  comments.forEach((comment, index) => {
    const markerStart = start + index * 0.4
    const commentStart = markerStart + markerReveal

    timeline
      .to(markers[index], { autoAlpha: 1, duration: markerReveal, ease: 'sine.out' }, markerStart)
      .to(hero, {
        '--intro-review-pan': () => getGalleryReviewPan(review, comment), duration: markerReveal, ease: 'power2.out',
      }, markerStart)
      .fromTo(comment, { autoAlpha: 0, y: 6 }, {
        autoAlpha: 1, y: 0, duration: commentReveal, ease: 'power2.out', immediateRender: false,
      }, commentStart)
  })
  timeline.to({}, { duration: 1.21 })
}
