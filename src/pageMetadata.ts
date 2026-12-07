const siteTitle = 'SceneSpect (신스팩트) - AI 영상·음성 심의 및 부적절 구간 자동 탐지'

export function getPageMetadata(pathname: string) {
  let path = pathname
  try {
    path = decodeURI(pathname)
  } catch {
    // Keep matching the original path if it has malformed URL escapes.
  }

  if (/^\/login\/*$/i.test(path)) {
    return { title: '로그인 | SceneSpect', noindex: true, htmlFile: 'login.html' }
  }

  if (/^\/(?:signup|password|oauth|teams|projects|mypage|settings)(?:\/|$)/i.test(path)) {
    return { title: siteTitle, noindex: true, htmlFile: 'noindex.html' }
  }

  return { title: siteTitle, noindex: false, htmlFile: 'index.html' }
}
