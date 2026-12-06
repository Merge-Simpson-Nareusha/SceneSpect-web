import type { CSSProperties } from 'react'
import full from '../../assets/logos/scenespect-logo-full.svg'
import fullOnDark from '../../assets/logos/scenespect-logo-full-dark.svg'
import symbol from '../../assets/logos/scenespect-logo-symbol.svg'
import wordmark from '../../assets/logos/scenespect-logo-wordmark.svg'

const logos = {
  full: { src: full, width: 211, height: 66 },
  fullOnDark: { src: fullOnDark, width: 211, height: 66 },
  symbol: { src: symbol, width: 47, height: 59 },
  wordmark: { src: wordmark, width: 206, height: 53 },
}

export type BrandLogoProps = {
  variant?: keyof typeof logos | 'adaptive'
  width?: number
  decorative?: boolean
  className?: string
}

export default function BrandLogo({
  variant = 'full',
  width,
  decorative = false,
  className = '',
}: BrandLogoProps) {
  if (variant === 'adaptive') {
    return (
      <>
        <BrandLogo
          variant="full"
          width={width}
          decorative={decorative}
          className={`account-theme-logo-light ${className}`}
        />
        <BrandLogo
          variant="fullOnDark"
          width={width}
          decorative={decorative}
          className={`account-theme-logo-dark hidden ${className}`}
        />
      </>
    )
  }

  const logo = logos[variant]
  const renderedWidth = width ?? logo.width
  return (
    <img
      src={logo.src}
      alt={decorative ? '' : 'SceneSpect'}
      width={renderedWidth}
      height={(renderedWidth * logo.height) / logo.width}
      style={{ '--brand-logo-width': `${renderedWidth}px` } as CSSProperties}
      className={`brand-logo block shrink-0 object-contain ${className}`}
    />
  )
}
