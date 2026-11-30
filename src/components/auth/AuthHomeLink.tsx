import BrandLogo from '../common/BrandLogo'
import { commonStyles } from '../common/styles'

export default function AuthHomeLink() {
  return (
    <a href="/" aria-label="SceneSpect 소개 페이지" className={`${commonStyles.controlRadius} ${commonStyles.focus}`}>
      <BrandLogo variant="symbol" decorative className="h-[clamp(1.5rem,2.64cqw,2.375rem)] w-auto" />
    </a>
  )
}
