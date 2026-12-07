import { useState } from 'react'
import userIcon from '../../assets/icons/navigation/user.svg'

const sizes = {
  issue: { outer: 'size-[28px]', icon: 'size-[13px]' },
  comment: { outer: 'size-[24px]', icon: 'size-[11px]' },
  popover: { outer: 'size-4', icon: 'size-2' },
}

export default function ReviewAvatar({ src, size }: { src?: string; size: keyof typeof sizes }) {
  const [failedSrc, setFailedSrc] = useState<string>()
  const photo = src && src !== failedSrc

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--theme-raised,#f0f1f2)] ${sizes[size].outer}`}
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
          className={`theme-icon opacity-70 ${sizes[size].icon}`}
        />
      )}
    </span>
  )
}
