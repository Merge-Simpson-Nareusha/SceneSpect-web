import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router'
import { getPageMetadata } from '../../pageMetadata'

export default function PageMetadata() {
  const { pathname } = useLocation()
  const { title, noindex } = getPageMetadata(pathname)

  useLayoutEffect(() => {
    document.title = title
    const robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')

    if (!noindex) {
      robots?.remove()
      return
    }

    if (!robots) {
      const tag = document.createElement('meta')
      tag.name = 'robots'
      tag.content = 'noindex'
      document.head.append(tag)
    }
  }, [title, noindex])

  return null
}
