import type { AnchorHTMLAttributes } from 'react'
import { Link, useInRouterContext } from 'react-router'

export default function AppLink({
  href,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const hasRouter = useInRouterContext()
  if (hasRouter && href.startsWith('/') && !href.startsWith('//')) {
    return <Link to={href} {...props} />
  }
  return <a href={href} {...props} />
}
