/** Resolve media paths against a base URL while preserving any base path prefix. */
export function resolveMediaResourceUrl(url: string, mediaBaseUrl: string) {
  if (!url) return url

  try {
    const base = new URL(`${mediaBaseUrl.replace(/\/+$/, '')}/`)
    const isAbsoluteUrl = /^[a-z][a-z\d+.-]*:/i.test(url)
    const isProtocolRelativeUrl = url.startsWith('//')
    const resource = new URL(
      isAbsoluteUrl || isProtocolRelativeUrl ? url : url.replace(/^\/+/, ''),
      base,
    )
    if (resource.origin !== base.origin) return resource.toString()

    const prefix = base.pathname.replace(/\/+$/, '')
    if (prefix && resource.pathname.startsWith(`${prefix}/media/`)) {
      return resource.toString()
    }

    if (prefix && resource.pathname.startsWith('/media/')) {
      resource.pathname = `${prefix}${resource.pathname}`
    }

    return resource.toString()
  } catch {
    return url
  }
}
