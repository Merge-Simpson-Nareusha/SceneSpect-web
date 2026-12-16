import AppLink from '../common/AppLink'
import BrandLogo from '../common/BrandLogo'
import AccountButton from '../common/AccountButton'
import type { AccountButtonProps } from '../common/AccountButton'
import { commonStyles } from '../common/styles'
import { CommonButtonLink } from '../common/CommonButton'

type HeaderAccountState =
  | { accountOpen: boolean; onAccountOpenChange: (open: boolean) => void }
  | { accountOpen?: undefined; onAccountOpenChange?: never }

type HeaderAuthProps =
  | { auth: 'guest'; loginHref: string; signupHref?: string }
  | ({ auth: 'signedIn' } & Pick<
      AccountButtonProps,
      'userName' | 'email' | 'avatarUrl' | 'profileHref' | 'settingsHref' | 'onLogout'
    > &
      HeaderAccountState)

export type NavigationHeaderProps = HeaderAuthProps & {
  homeHref: string
  onHomeClick?: () => void
  links: { label: string; href: string; showOnMobile?: boolean }[]
  activeHref?: string
  sticky?: boolean
  analysisTheme?: boolean
  className?: string
}

/** 공통 헤더. API 대신 props로 사용자 정보와 동작을 전달합니다. */
export default function NavigationHeader(props: NavigationHeaderProps) {
  const { homeHref, links, activeHref, sticky = false, className = '' } = props
  const mobileLinks = links.filter(({ showOnMobile }) => showOnMobile)
  const focusClasses = commonStyles.focus
  const logoSize = 'max-lg:w-[clamp(104px,22vw,164px)]'
  const accountState =
    props.auth === 'signedIn' && props.accountOpen !== undefined
      ? { open: props.accountOpen, onOpenChange: props.onAccountOpenChange }
      : {}
  return (
    <header
      className={`${sticky ? 'sticky top-0 z-50' : 'relative z-10'} w-full bg-[var(--theme-surface,#fff)]/80 text-[var(--theme-text,#16181d)] backdrop-blur-[20px] ${className}`}
    >
      <div
        className={`mx-auto grid min-h-[80px] w-full grid-cols-[minmax(0,1fr)_minmax(0,160px)] grid-rows-[56px_auto] items-center gap-x-[16px] gap-y-1 px-5 py-[12px] lg:h-[80px] lg:grid-cols-[minmax(164px,1fr)_auto_minmax(164px,1fr)] lg:grid-rows-1 lg:gap-x-[24px] lg:gap-y-0 ${props.analysisTheme ? 'max-w-[1512px] lg:px-[clamp(24px,3.97vw,60px)]' : 'sm:px-6 xl:px-8 2xl:px-10'} ${mobileLinks.length ? '' : 'max-lg:grid-rows-[56px]'}`}
      >
        <AppLink
          href={homeHref}
          onClick={(event) => {
            if (
              props.onHomeClick &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.shiftKey &&
              !event.altKey
            ) {
              event.preventDefault()
              props.onHomeClick()
            }
          }}
          aria-label="SceneSpect 홈"
          className={`flex min-h-[44px] w-fit items-center ${commonStyles.controlRadius} ${focusClasses}`}
        >
          {props.analysisTheme ? (
            <>
              <BrandLogo width={164} decorative className={`${logoSize} intro-nav__logo--default`} />
              <BrandLogo
                variant="fullOnDark"
                width={164}
                decorative
                className={`${logoSize} intro-nav__logo--dark`}
              />
            </>
          ) : (
            <BrandLogo variant="adaptive" width={164} decorative className={logoSize} />
          )}
        </AppLink>
        <nav
          aria-label="주 메뉴"
          className="hidden items-center gap-[clamp(24px,2.12vw,32px)] text-[16px] leading-[24px] tracking-[-0.32px] lg:flex"
        >
          {links.map(({ label, href }) => (
            <AppLink
              key={href}
              href={href}
              aria-current={activeHref === href ? 'page' : undefined}
              className={`flex min-h-[44px] items-center ${commonStyles.controlRadius} whitespace-nowrap transition-colors duration-150 hover:text-[var(--theme-link,#2962ff)] motion-reduce:transition-none ${activeHref === href ? 'text-[var(--theme-link,#2962ff)]' : ''} ${focusClasses}`}
            >
              {label}
            </AppLink>
          ))}
        </nav>
        <div className="flex min-w-0 items-center justify-end gap-[8px]">
          {props.auth === 'guest' ? (
            <div className="flex items-center gap-2">
              <CommonButtonLink className={props.analysisTheme ? 'intro-nav__action' : ''} href={props.loginHref}>
                로그인
              </CommonButtonLink>
              {props.signupHref && (
                <CommonButtonLink
                  className={props.analysisTheme ? 'intro-nav__action' : ''}
                  variant="compactDark"
                  href={props.signupHref}
                >
                  회원가입
                </CommonButtonLink>
              )}
            </div>
          ) : (
            <AccountButton
              align="end"
              userName={props.userName}
              email={props.email}
              avatarUrl={props.avatarUrl}
              profileHref={props.profileHref ?? '/mypage'}
              settingsHref={props.settingsHref ?? '/settings'}
              onLogout={props.onLogout}
              {...accountState}
            />
          )}
        </div>
        {mobileLinks.length > 0 && (
          <nav
            aria-label="모바일 주 메뉴"
            className="col-span-2 flex min-w-0 items-center gap-6 overflow-x-auto whitespace-nowrap text-[13px] leading-[20px] lg:hidden"
          >
            {mobileLinks.map(({ label, href }) => (
              <AppLink
                key={href}
                href={href}
                aria-current={activeHref === href ? 'page' : undefined}
                className={`flex min-h-[28px] shrink-0 items-center ${commonStyles.controlRadius} transition-colors duration-150 hover:text-[var(--theme-link,#2962ff)] motion-reduce:transition-none ${activeHref === href ? 'text-[var(--theme-link,#2962ff)]' : ''} ${focusClasses}`}
              >
                {label}
              </AppLink>
            ))}
          </nav>
        )}
      </div>
    </header>
  )
}
