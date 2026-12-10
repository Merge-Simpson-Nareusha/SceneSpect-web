import authImage from '../../assets/images/auth/auth-side-visual.webp'

const transparentPixel =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

export default function AuthSideVisual() {
  return (
    <picture className="size-full">
      <source media="(width < 48rem)" srcSet={transparentPixel} />
      <img src={authImage} alt="" width="692" height="879" className="size-full object-contain" />
    </picture>
  )
}
