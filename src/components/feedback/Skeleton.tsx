export default function Skeleton({
  className = '',
  circle = false,
}: {
  className?: string
  circle?: boolean
}) {
  return (
    <span
      aria-hidden="true"
      className={`block bg-[var(--theme-strong,#dce3ec)] motion-safe:animate-pulse ${circle ? 'rounded-full' : 'rounded-[5px]'} ${className}`}
    />
  )
}
