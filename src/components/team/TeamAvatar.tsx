import { useState } from 'react'
import defaultAvatar from '../../assets/icons/team/card-avatar.svg'
import { resolveApiResourceUrl } from '../../services/api'

export default function TeamAvatar({
  src,
  initial,
  className,
}: {
  src?: string | null
  initial?: string
  className: string
}) {
  const imageUrl = src ? resolveApiResourceUrl(src) : undefined
  const [failedUrl, setFailedUrl] = useState<string>()

  if (imageUrl && imageUrl !== failedUrl) {
    return (
      <img src={imageUrl} alt="" onError={() => setFailedUrl(imageUrl)} className={className} />
    )
  }

  return initial ? (
    <span aria-hidden="true" className={`grid place-items-center ${className}`}>
      {initial}
    </span>
  ) : (
    <img src={defaultAvatar} alt="" className={className} />
  )
}
