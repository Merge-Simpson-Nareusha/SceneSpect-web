import { useState } from 'react'
import userIcon from '../../assets/icons/navigation/user.svg'

export default function ReviewAvatar({ src, size }: { src?: string; size: 'issue' | 'comment' }) {
  const [failedSrc, setFailedSrc] = useState<string>()
  const photo = src && src !== failedSrc

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--theme-raised,#f0f1f2)] ${size === 'issue' ? 'size-[28px]' : 'size-[24px]'}`}
    >
      {photo ? (
        <img
          src={src}
          alt=""
          className="size-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <img
          src={userIcon}
          alt=""
          className={`theme-icon opacity-70 ${size === 'issue' ? 'size-[13px]' : 'size-[11px]'}`}
        />
      )}
    </span>
  )
}
