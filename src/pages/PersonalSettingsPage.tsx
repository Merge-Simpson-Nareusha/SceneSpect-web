import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, NavLink, useNavigate, useParams } from 'react-router'
import { commonStyles } from '../components/common/styles'
import NavigationHeader from '../components/layout/NavigationHeader'
import {
  SettingsItem,
  SettingsSectionHeading,
  SettingsThemeOption,
  type SettingsTheme,
} from '../components/settings'
import { getCachedUser, logout, type AuthUser } from '../services/auth'

const sections = {
  profile: {
    label: '프로필',
    heading: '프로필',
    caption: 'Profile',
    description: '내 정보를 확인하고 프로필을 관리하세요.',
    href: '/settings/profile',
  },
  account: {
    label: '계정 설정',
    heading: '설정',
    caption: 'Account settings',
    description: '계정 정보와 Scene-Spect 사용 환경을 관리할 수 있어요.',
    href: '/settings',
  },
  display: {
    label: '화면 설정',
    heading: '화면 설정',
    caption: 'Display',
    description: '화면 테마와 표시 방식을 선택하세요.',
    href: '/settings/display',
  },
  service: {
    label: '서비스 정보',
    heading: '서비스 정보',
    caption: 'About Scene-Spect',
    description: 'Scene-Spect의 서비스 안내와 정책을 확인하세요.',
    href: '/settings/service',
  },
} as const

const themeLabels = { light: '라이트', dark: '다크', system: '시스템 설정' } as const
const themes: SettingsTheme[] = ['light', 'dark', 'system']
const themeDescriptions = {
  light: '밝은 화면을 기본으로 사용합니다.',
  dark: '어두운 화면을 기본으로 사용합니다.',
  system: '기기의 화면 모드에 따라 표시합니다.',
}
const panel = 'overflow-hidden rounded-[12px] border border-[#e4e8ef] bg-white'
const muted = 'text-[14px] leading-[20px] text-[#6e7887]'

function SettingsGroup({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="space-y-[16px]">
      <SettingsSectionHeading title={title} description={description} />
      <div className={panel}>{children}</div>
    </section>
  )
}

function AccountSettings({ theme, onLogout }: { theme: SettingsTheme; onLogout?: () => void }) {
  return (
    <>
      <SettingsGroup
        title="프로필 및 계정"
        description="내 계정의 기본 정보를 확인하고 수정합니다."
      >
        <SettingsItem
          title="프로필 정보"
          description="이름과 프로필 이미지를 관리합니다."
          actionLabel="수정"
          href={sections.profile.href}
        />
        <SettingsItem
          title="이메일"
          description="계정에 연결된 이메일을 확인합니다."
          actionLabel="확인"
          href={sections.profile.href}
        />
        <SettingsItem
          title="비밀번호 변경"
          description="계정의 비밀번호를 변경합니다."
          actionLabel="변경"
          href="/password/forgot"
        />
      </SettingsGroup>
      <SettingsGroup
        title="화면 및 사용 환경"
        description="서비스 표시 방식과 내 작업을 확인합니다."
      >
        <SettingsItem
          title="화면 테마"
          description="원하는 화면 테마를 선택합니다."
          actionLabel={themeLabels[theme]}
          href={sections.display.href}
        />
        <SettingsItem
          title="내 프로젝트"
          description="내가 참여 중인 프로젝트를 확인합니다."
          actionLabel="보기"
        />
      </SettingsGroup>
      <SettingsGroup
        title="서비스 및 계정 관리"
        description="정책 문서를 확인하고 로그인 상태를 관리합니다."
      >
        <SettingsItem
          title="이용약관"
          description="서비스 이용약관을 확인합니다."
          actionLabel="보기"
          href={sections.service.href}
        />
        <SettingsItem
          title="개인정보처리방침"
          description="개인정보 처리 및 보호 내용을 확인합니다."
          actionLabel="보기"
          href={sections.service.href}
        />
        <SettingsItem
          title="로그아웃"
          description="현재 계정에서 로그아웃합니다."
          actionLabel="로그아웃"
          onAction={onLogout}
        />
      </SettingsGroup>
    </>
  )
}

function ProfileSettings({ user }: { user: AuthUser | null }) {
  const name = user?.nickname || user?.username || '사용자 이름'
  return (
    <>
      <section
        aria-label="프로필 정보"
        className={`${panel} flex min-h-[180px] flex-wrap items-center gap-x-[24px] gap-y-[18px] px-[24px] py-[24px] sm:pr-[64px]`}
      >
        <div
          aria-hidden="true"
          className="grid size-[72px] shrink-0 place-items-center overflow-hidden rounded-full bg-[#edf2ff] text-[40px] font-semibold text-[#2864e9] sm:size-[98px]"
        >
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="" className="size-full object-cover" />
          ) : user ? (
            Array.from(name)[0]
          ) : (
            'U'
          )}
        </div>
        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <h2 className="text-[24px] leading-[30px] font-bold">{name}</h2>
          <p className={`mt-[4px] ${muted}`}>{user?.username ? `@${user.username}` : '—'}</p>
          <p className={`mt-[12px] ${muted}`}>이 정보는 서비스 내 프로필에 표시됩니다.</p>
        </div>
        <button
          type="button"
          disabled
          className="min-h-[36px] rounded-[10px] border border-[#e4e8ef] px-[30px] text-[13px] font-medium text-[#2864e9]"
        >
          이미지 변경
        </button>
      </section>
      <SettingsGroup title="기본 정보" description="계정에 연결된 정보를 확인하고 변경합니다.">
        <SettingsItem
          title="이름"
          description="서비스에서 표시되는 이름입니다."
          actionLabel="수정"
        />
        <SettingsItem
          title="아이디"
          description="계정을 구분하는 고유 아이디입니다."
          actionLabel="확인"
        />
        <SettingsItem
          title="이메일"
          description={user?.email || '계정에 연결된 이메일입니다.'}
          actionLabel="확인"
        />
      </SettingsGroup>
      <SettingsGroup title="팀 및 활동" description="참여 중인 팀과 프로젝트를 확인합니다.">
        <SettingsItem
          title="소속 팀"
          description="참여 중인 팀을 확인합니다."
          actionLabel="내 팀 보기"
          href="/teams"
        />
        <SettingsItem
          title="내 프로젝트"
          description="참여 중인 영상 프로젝트를 확인합니다."
          actionLabel="프로젝트 보기"
        />
      </SettingsGroup>
    </>
  )
}

function DisplaySettings({
  theme,
  onSelect,
}: {
  theme: SettingsTheme
  onSelect: (theme: SettingsTheme) => void
}) {
  return (
    <>
      <section className="space-y-[36px]">
        <SettingsSectionHeading
          title="화면 테마"
          description="원하는 모드를 선택해 Scene-Spect 화면을 설정할 수 있어요."
        />
        <div
          role="radiogroup"
          aria-label="화면 테마"
          className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-[22px]"
        >
          {themes.map((option) => (
            <SettingsThemeOption
              key={option}
              theme={option}
              selected={theme === option}
              name="settings-theme"
              onSelect={onSelect}
              className="w-full"
            />
          ))}
        </div>
        <div className={`${panel} min-h-[104px] px-[22px] py-[18px]`}>
          <h3 className="text-[16px] font-semibold">현재 적용할 테마</h3>
          <p aria-live="polite" className={`mt-[6px] ${muted}`}>
            {themeLabels[theme]} 모드 · {themeDescriptions[theme]}
          </p>
        </div>
      </section>
      <SettingsGroup
        title="테마 적용 안내"
        description="테마는 화면 표시에만 적용되며 분석 데이터에는 영향을 주지 않습니다."
      >
        <div className="px-[24px] py-[20px]">
          <h3 className="mb-[10px] text-[16px] font-semibold">화면 설정 안내</h3>
          <ul className={`space-y-[10px] ${muted}`}>
            <li>라이트 모드는 밝은 화면으로 표시합니다.</li>
            <li>다크 모드는 어두운 화면으로 표시합니다.</li>
            <li>시스템 설정은 기기의 화면 모드에 따라 표시합니다.</li>
          </ul>
        </div>
      </SettingsGroup>
    </>
  )
}

function ServiceSettings() {
  return (
    <>
      <section
        aria-label="Scene-Spect 소개"
        className={`${panel} min-h-[194px] px-[25px] py-[24px]`}
      >
        <h2 className="text-[24px] leading-[30px] font-bold">SCENE SPECT</h2>
        <p className="mt-[7px] text-[17px] font-semibold">
          장면을 살펴보고, 더 나은 영상을 준비하세요.
        </p>
        <p className={`mt-[9px] ${muted}`}>
          YouTube 영상을 장면 단위로 분석해 채널 특성과 비교하고,
          <br className="hidden sm:block" /> 검토가 필요한 구간과 수정 방향을 Advisory로 제안하는
          서비스입니다.
        </p>
      </section>
      <SettingsGroup
        title="약관 및 정책"
        description="서비스 이용과 개인정보 보호 관련 문서입니다."
      >
        <SettingsItem
          title="서비스 이용약관"
          description="서비스 이용 조건을 확인합니다."
          actionLabel="확인"
        />
        <SettingsItem
          title="개인정보처리방침"
          description="개인정보 수집 및 처리에 관한 안내입니다."
          actionLabel="확인"
        />
      </SettingsGroup>
      <SettingsGroup title="고객지원 및 안내" description="서비스 관련 도움말과 정보를 제공합니다.">
        <SettingsItem
          title="고객지원"
          description="문의 수단은 추후 확정됩니다."
          actionLabel="준비 중"
          status
        />
        <SettingsItem
          title="서비스 소개"
          description="Scene-Spect 프로젝트를 알아봅니다."
          actionLabel="확인"
        />
      </SettingsGroup>
      <aside className="min-h-[124px] rounded-[10px] bg-[#edf2ff] px-[22px] py-[18px]">
        <h2 className="text-[16px] font-semibold text-[#2864e9]">분석 결과 이용 안내</h2>
        <p className="mt-[8px] text-[14px] leading-[19px]">
          Scene-Spect의 분석 결과는 제작자의 사전 검토를 위한 조언입니다.
          <br className="hidden sm:block" /> YouTube의 실제 심사 결과나 수익창출 여부를 보장하지
          않습니다.
        </p>
      </aside>
    </>
  )
}

export default function PersonalSettingsPage() {
  const { section: routeSection } = useParams()
  const section = routeSection ?? 'account'
  const navigate = useNavigate()
  const [user] = useState(getCachedUser)
  const [theme, setTheme] = useState<SettingsTheme>(() => {
    const savedTheme = user?.displayTheme?.toLowerCase()
    return savedTheme === 'dark' || savedTheme === 'system' ? savedTheme : 'light'
  })

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [section])

  if (routeSection === 'account' || !Object.hasOwn(sections, section))
    return <Navigate to={sections.account.href} replace />
  const current = sections[section as keyof typeof sections]
  const handleLogout = async () => {
    try {
      await logout()
    } catch {
      // 로그아웃 요청이 실패해도 기존 인증 서비스에서 로컬 세션을 정리합니다.
    }
    navigate('/login', { replace: true })
  }

  const headerProps = {
    homeHref: user ? '/teams' : '/',
    links: [{ label: '서비스', href: sections.service.href }],
  }

  return (
    <div className="min-h-svh bg-[#f5f6f8] text-[#171a21]">
      {user ? (
        <NavigationHeader
          {...headerProps}
          auth="signedIn"
          userName={user.nickname || user.username}
          email={user.email}
          profileHref={sections.profile.href}
          settingsHref={sections.account.href}
          onLogout={handleLogout}
        />
      ) : (
        <NavigationHeader {...headerProps} auth="guest" loginHref="/login" />
      )}
      <div className="mx-auto grid max-w-[1512px] gap-[24px] px-[20px] pt-[32px] pb-[56px] md:grid-cols-[clamp(154px,15.35vw,232px)_minmax(0,782px)] md:gap-x-[clamp(24px,5.35vw,81px)] md:px-[clamp(32px,6.08vw,92px)] md:pt-[56px]">
        <aside>
          <h2 className="text-[25px] leading-[32px] font-bold">내 설정</h2>
          <p className={`mt-[7px] ${muted}`}>계정과 환경을 관리하세요.</p>
          <nav
            aria-label="내 설정"
            className="mt-[24px] grid grid-cols-2 gap-[6px] sm:grid-cols-4 md:mt-[32px] md:grid-cols-1"
          >
            {Object.values(sections).map(({ label, href }) => (
              <NavLink
                key={href}
                to={href}
                end
                className={({ isActive }) =>
                  `flex min-h-[46px] items-center rounded-[10px] px-[16px] text-[15px] ${isActive ? 'bg-white font-semibold text-[#2864e9]' : 'text-[#646e7c] hover:bg-white/70'} ${commonStyles.focus}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <div className="min-w-0 space-y-[16px]">
          <header>
            <p className="text-[12px] leading-[16px] font-semibold text-[#2864e9] uppercase">
              {current.caption}
            </p>
            <h1 className="mt-[12px] text-[32px] leading-[42px] font-bold md:text-[36px] md:leading-[46px]">
              {current.heading}
            </h1>
            <p className={`mt-[12px] ${muted}`}>{current.description}</p>
          </header>
          {section === 'account' && (
            <AccountSettings theme={theme} onLogout={user ? handleLogout : undefined} />
          )}
          {section === 'profile' && <ProfileSettings user={user} />}
          {section === 'display' && <DisplaySettings theme={theme} onSelect={setTheme} />}
          {section === 'service' && <ServiceSettings />}
        </div>
      </div>
    </div>
  )
}
