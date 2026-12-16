import teamGithubProfile from '../assets/images/team-github-profile.png'
import { useNavigate } from 'react-router'
import { commonStyles } from '../components/common/styles'
import NavigationHeader from '../components/layout/NavigationHeader'
import { SIGNED_IN_NAVIGATION_LINKS } from '../components/layout/navigationLinks'
import { useNavigationAuth } from '../hooks/useNavigationAuth'

const organization = 'https://github.com/Merge-Simpson-Nareusha'

const teamMembers = [
  { name: 'OPTION0179', username: 'options0179', avatarId: 269641404, role: '팀장 · PM' },
  {
    name: 'injisung',
    username: 'injisung0818-spec',
    avatarId: 259349831,
    role: '디자인 · 프론트엔드',
  },
  { name: '희린', username: 'linnnn-8', avatarId: 271139781, role: '디자인 · 프론트엔드' },
  {
    name: 'cjsgodls',
    username: 'cjsgodls',
    avatarUrl: 'https://github.com/cjsgodls.png',
    role: '프론트엔드',
  },
  { name: 'Jaeyun Kim', username: 'kimjaeyun124', avatarId: 270632943, role: '백엔드 · DevOps' },
  { name: '김정진', username: 'powerGumdam', avatarId: 272492210, role: 'AI' },
  { name: '한경인', username: 'ahzzzwze', avatarId: 200037334, role: 'AI' },
]

const teamMemberGroups = [
  { title: '팀장', members: teamMembers.filter((member) => member.role.includes('팀장')) },
  {
    title: '프론트엔드',
    members: teamMembers.filter((member) => member.role.includes('프론트엔드')),
  },
  { title: '백엔드', members: teamMembers.filter((member) => member.role.includes('백엔드')) },
  { title: 'AI', members: teamMembers.filter((member) => member.role.includes('AI')) },
]

export default function TeamIntroPage() {
  const navigate = useNavigate()
  const { user, ready, signOut } = useNavigationAuth()
  const links = user
    ? SIGNED_IN_NAVIGATION_LINKS
    : [
        { label: '서비스 소개', href: '/#service' },
        { label: '가격안내', href: '/#projects' },
        { label: '팀소개', href: '/about/team', showOnMobile: true },
      ]

  if (!ready) return null

  return (
    <div className="min-h-svh bg-[var(--theme-surface,#fff)] text-[var(--theme-text,#16181d)]">
      <NavigationHeader
        {...(user
          ? {
              auth: 'signedIn' as const,
              userName: user.nickname,
              email: user.email,
              avatarUrl: user.avatarUrl,
              onLogout: async () => {
                await signOut()
                navigate('/login', { replace: true })
              },
            }
          : { auth: 'guest' as const, loginHref: '/login', signupHref: '/signup' })}
        homeHref="/"
        links={links}
        activeHref="/about/team"
      />

      <section
        aria-labelledby="team-intro-title"
        className="mx-auto w-full max-w-[1220px] px-5 py-[clamp(48px,8vh,96px)] sm:px-[40px]"
      >
        <div className="mb-[36px] flex flex-wrap items-end justify-between gap-5 sm:mb-[48px]">
          <div className="flex min-w-0 items-center gap-4 sm:gap-6">
            <img
              src={teamGithubProfile}
              alt="Merge-Simpson-Nareusha GitHub 프로필"
              width={200}
              height={200}
              className="size-[88px] shrink-0 rounded-full object-cover sm:size-[120px] lg:size-[136px]"
            />
            <div className="min-w-0">
              <h1
                id="team-intro-title"
                className="text-[clamp(36px,5vw,60px)] leading-[1.08] font-bold tracking-[-0.055em]"
              >
                팀 소개
              </h1>
              <p className="mt-3 text-[16px] leading-relaxed text-[var(--theme-muted,#525e71)] sm:text-[18px]">
                SceneSpect를 만드는 사람들입니다.
              </p>
            </div>
          </div>
          <a
            href={organization}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex min-h-[44px] items-center gap-2 text-[14px] font-semibold text-[var(--theme-link,#1d4ed8)] hover:underline ${commonStyles.focus}`}
          >
            GitHub 조직 <span aria-hidden="true">↗</span>
          </a>
        </div>

        <div className="space-y-12">
          {teamMemberGroups.map(({ title, members }) => (
            <section key={title} aria-labelledby={`team-group-${title}`}>
              <h2
                id={`team-group-${title}`}
                className="mb-5 text-[22px] font-semibold tracking-[-0.03em]"
              >
                {title}
              </h2>
              <ul
                aria-label={`${title} 팀원`}
                className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3"
              >
                {members.map(({ name, username, avatarId, avatarUrl, role }) => (
                  <li key={username}>
                    <a
                      href={`https://github.com/${username}`}
                      target="_blank"
                      rel="noreferrer"
                      className={`group flex items-center gap-4 sm:gap-5 ${commonStyles.focus}`}
                    >
                      <img
                        src={
                          avatarUrl ??
                          `https://avatars.githubusercontent.com/u/${avatarId}?s=160&v=4`
                        }
                        alt=""
                        width={104}
                        height={104}
                        className="size-[80px] shrink-0 rounded-full object-cover sm:size-[104px]"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0 flex-1">
                        <h2 className="text-[19px] leading-snug font-semibold [overflow-wrap:anywhere] group-hover:underline">
                          {name}
                        </h2>
                        {name !== username && (
                          <p className="mt-1 text-[14px] font-medium [overflow-wrap:anywhere] text-[var(--theme-link,#1d4ed8)]">
                            @{username}
                          </p>
                        )}
                        <p className="mt-2 text-[13px] font-medium text-[var(--theme-muted,#64748b)]">{role}</p>
                      </div>
                      <span aria-hidden="true" className="shrink-0 text-[17px] text-[var(--theme-muted,#64748b)]">
                        ↗
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </div>
  )
}
