const siteTitle = 'SceneSpect - AI 기반 영상 검토 및 협업 플랫폼'

export function getPageMetadata(pathname: string) {
  let path = pathname
  try {
    path = decodeURI(pathname)
  } catch {
    // Keep matching the original path if it has malformed URL escapes.
  }

  if (/^\/login\/*$/i.test(path)) {
    return { title: '로그인 | SceneSpect', robots: 'noindex, nofollow', htmlFile: 'login.html' }
  }

  if (/^\/(?:signup|password|oauth|teams|projects|mypage|settings)(?:\/|$)/i.test(path)) {
    return { title: siteTitle, robots: 'noindex', htmlFile: 'noindex.html' }
  }

  return { title: siteTitle, robots: null, htmlFile: 'index.html' }
}
