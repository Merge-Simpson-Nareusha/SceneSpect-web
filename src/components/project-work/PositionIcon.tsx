export default function PositionIcon({
  className = 'size-4',
  crosshair = false,
}: {
  className?: string
  crosshair?: boolean
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {crosshair ? (
        <>
          <circle cx="10" cy="10" r="5.5" />
          <path d="M10 2v5m0 6v5M2 10h5m6 0h5" />
        </>
      ) : (
        <>
          <path d="M15.5 8.2c0 3.7-5.5 8-5.5 8s-5.5-4.3-5.5-8a5.5 5.5 0 1 1 11 0Z" />
          <circle cx="10" cy="8" r="1.7" />
        </>
      )}
    </svg>
  )
}
