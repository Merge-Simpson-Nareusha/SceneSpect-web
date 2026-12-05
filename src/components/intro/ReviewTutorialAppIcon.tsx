import { useId } from 'react'

type TutorialIconKind = 'team' | 'project' | 'guide' | 'pricing' | 'playback'

const materialColors: Record<TutorialIconKind, string> = {
  team: '#c5d9ee',
  project: '#c9f6d0',
  guide: '#ffcbd5',
  pricing: '#ffdc78',
  playback: '#d8d8dc',
}

export default function ReviewTutorialAppIcon({
  kind,
  isPlaying = false,
}: {
  kind: TutorialIconKind
  isPlaying?: boolean
}) {
  const materialId = useId()
  const material = `url(#${materialId})`

  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={materialId} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor={materialColors[kind]} />
        </linearGradient>
      </defs>

      {kind === 'team' && (
        <>
          <circle cx="27" cy="14" r="4.8" fill="#d1edff" />
          <path d="M22 23.6a7.5 7.5 0 0 1 13 5v1a1.5 1.5 0 0 1-1.5 1.5h-7.8Z" fill="#a6c9eb" />
          <circle cx="15" cy="13.2" r="6" fill={material} />
          <path d="M5 31.2a10 10 0 0 1 20 0c0 1-.8 1.8-1.8 1.8H6.8c-1 0-1.8-.8-1.8-1.8Z" fill={material} />
          <path d="M11.5 10.9a4.2 4.2 0 0 1 3.4-1.8" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}

      {kind === 'project' && (
        <>
          <path d="M7 17h26v12.8a3.2 3.2 0 0 1-3.2 3.2H10.2A3.2 3.2 0 0 1 7 29.8Z" fill={material} />
          <path d="M7 17h26v4H7Z" fill="#e8ffeb" />
          <g transform="rotate(-13 8 15)">
            <rect x="7" y="9" width="25" height="7" rx="2.4" fill={material} />
            <path d="m12 9 4 7h-4l-4-6.1A2.4 2.4 0 0 1 9.4 9Zm10 0 4 7h-4l-4-7Z" fill="#147b32" />
          </g>
          <path d="M20 23v6.3m-3.15-3.15h6.3" stroke="#147b32" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {kind === 'guide' && (
        <>
          <path d="M20 14.2C16.6 11.4 11.5 10.4 6 12v16.5a1.5 1.5 0 0 0 1.8 1.4c4.8-1 8.6-.2 12.2 2.1 3.6-2.3 7.4-3.1 12.2-2.1a1.5 1.5 0 0 0 1.8-1.4V12c-5.5-1.6-10.6-.6-14 2.2Z" fill="#ff8ea6" />
          <path d="M20 13.4C16.5 10.6 11.5 9.7 6 11.5v16.1c5.5-1.5 10.5-.6 14 2.1 3.5-2.7 8.5-3.6 14-2.1V11.5c-5.5-1.8-10.5-.9-14 1.9Z" fill={material} />
          <path d="M20 14v15.1m-10-13.5a11 11 0 0 1 6 1.2m-6 3.1a11 11 0 0 1 6 1.2m8-4.3a11 11 0 0 1 6-1.2m-6 5.5a11 11 0 0 1 6-1.2" stroke="#a80032" strokeWidth="1.25" strokeLinecap="round" />
          <path d="M26 10.9c1-.2 2.1-.3 3.1-.2v6l-1.55-.9-1.55 1Z" fill="#ee2853" />
        </>
      )}

      {kind === 'pricing' && (
        <>
          <circle cx="20" cy="20" r="14" fill="#e69a19" />
          <circle cx="20" cy="18.8" r="13.6" fill={material} />
          <circle cx="20" cy="18.8" r="11" stroke="#eab33a" strokeWidth="1" />
          <path d="M24 14.6c-1-.9-2.4-1.4-4-1.4-2.3 0-4 1.1-4 2.9 0 4.1 8 1.3 8 5.6 0 1.8-1.7 3-4 3-1.7 0-3.3-.6-4.5-1.7M20 11.8v14" stroke="#92540c" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {kind === 'playback' && (
        <>
          <circle cx="20" cy="20" r="15.2" stroke="#e9e9ed" strokeOpacity=".86" strokeWidth="1.3" />
          <circle cx="20" cy="20" r="12.4" fill={material} />
          {isPlaying ? (
            <path d="M16 15h2.5v10H16zm5.5 0H24v10h-2.5z" fill="#44444b" />
          ) : (
            <path d="M17 14.9a.9.9 0 0 1 1.4-.75l7.1 5.1a.9.9 0 0 1 0 1.5l-7.1 5.1a.9.9 0 0 1-1.4-.75Z" fill="#44444b" />
          )}
        </>
      )}
    </svg>
  )
}
