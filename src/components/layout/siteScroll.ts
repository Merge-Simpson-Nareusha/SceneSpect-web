export const SITE_SCROLL_REQUEST = 'scenespect:site-scroll'

declare global {
  interface WindowEventMap {
    [SITE_SCROLL_REQUEST]: CustomEvent<number>
  }
}

export function scrollSiteTo(top: number) {
  const handled = !window.dispatchEvent(new CustomEvent(SITE_SCROLL_REQUEST, {
    detail: top,
    cancelable: true,
  }))
  if (!handled) window.scrollTo({ top, behavior: 'instant' })
}
