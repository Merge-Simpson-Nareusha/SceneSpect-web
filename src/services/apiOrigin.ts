/**
 * Tailscale(tailnet) 주소로 접속했는지 판단합니다.
 * tailnet 접속에서는 공개 도메인을 거치지 않도록 같은 출처의 /api, /media 경로를 사용합니다.
 */
export function isTailnetHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, '')
  if (host.endsWith('.ts.net')) return true

  const match = /^100\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host)
  if (!match) return false
  const octets = match.slice(1).map(Number)
  if (octets.some((octet) => octet > 255)) return false
  // Tailscale은 CGNAT 대역(100.64.0.0/10)의 주소를 사용합니다.
  return octets[0] >= 64 && octets[0] <= 127
}
