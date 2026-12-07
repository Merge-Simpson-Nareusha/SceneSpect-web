import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router'
import { getPageMetadata } from '../../pageMetadata'

export default function PageMetadata() {
  const { pathname } = useLocation()
  const { title, robots } = getPageMetadata(pathname)

  useLayoutEffect(() => {
    document.title = title
    const robotsTag = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')

    if (!robots) {
      robotsTag?.remove()
      return
    }

    const tag = robotsTag ?? document.createElement('meta')
    tag.name = 'robots'
    tag.content = robots
    if (!robotsTag) document.head.append(tag)
  }, [title, robots])

  return null
}
