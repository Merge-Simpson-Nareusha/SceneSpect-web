import { useHref } from 'react-router'

export const SIGNED_IN_NAVIGATION_LINKS = [
  { label: '내 팀', href: '/teams', showOnMobile: true },
  { label: '서비스 소개', href: '/#service', showOnMobile: true },
  { label: '팀소개', href: '/about/team', showOnMobile: true },
]

export function useSignedInNavigationLinks() {
  const teamsHref = useHref('/teams')
  return SIGNED_IN_NAVIGATION_LINKS.map((link) =>
    link.href === '/teams' ? { ...link, href: teamsHref } : link,
  )
}
