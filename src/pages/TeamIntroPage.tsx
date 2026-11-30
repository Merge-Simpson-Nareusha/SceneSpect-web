import { useNavigate } from 'react-router'
import teamGithubProfile from '../assets/images/team-github-profile.png'
import { commonStyles } from '../components/common/styles'
import NavigationHeader from '../components/layout/NavigationHeader'
import { getCachedUser, logout } from '../services/auth'

const organization = 'https://github.com/Merge-Simpson-Nareusha'

const teamMembers = [
  { name: 'injisung', username: 'injisung0818-spec', avatarId: 259349831 },
  { name: '김정진', username: 'powerGumdam', avatarId: 272492210 },
  { name: '한경인', username: 'ahzzzwze', avatarId: 200037334 },
  { name: '희린', username: 'linnnn-8', avatarId: 271139781 },
  { name: 'kimjaeyun124', username: 'kimjaeyun124', avatarId: 270632943 },
  { name: 'OPTION0179', username: 'options0179', avatarId: 269641404 },
]

export default function TeamIntroPage() {
  const navigate = useNavigate()
  const user = getCachedUser()
  const homeHref = user ? '/teams' : '/'
  const links = [
    { label: user ? '내 팀' : '서비스', href: homeHref },
    { label: '팀 소개', href: '/about/team' },
  ]

  const handleLogout = async () => {
    try {
      await logout()
    } catch {
      // 서버 요청에 실패해도 로컬 세션은 정리됩니다.
    }
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-svh bg-white text-[#16181d]">
      {user ? (
        <NavigationHeader
          auth="signedIn"
          userName={user.nickname}
          email={user.email}
          onLogout={handleLogout}
          homeHref={homeHref}
          links={links}
          activeHref="/about/team"
        />
      ) : (
        <NavigationHeader
          auth="guest"
          loginHref="/login"
          signupHref="/signup"
          homeHref={homeHref}
          links={links}
          activeHref="/about/team"
        />
      )}

      <section aria-labelledby="team-intro-title" className="mx-auto w-full max-w-[1220px] px-5 py-[clamp(48px,8vh,96px)] sm:px-[40px]">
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
              <h1 id="team-intro-title" className="text-[clamp(36px,5vw,60px)] leading-[1.08] font-bold tracking-[-0.055em]">
                팀 소개
              </h1>
              <p className="mt-3 text-[16px] leading-relaxed text-[#525e71] sm:text-[18px]">
                SceneSpect를 만드는 사람들입니다.
              </p>
            </div>
          </div>
          <a
            href={organization}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex min-h-[44px] items-center gap-2 text-[14px] font-semibold text-[#1d4ed8] hover:underline ${commonStyles.focus}`}
          >
            GitHub 조직 <span aria-hidden="true">↗</span>
          </a>
        </div>

        <ul aria-label="SceneSpect 팀원" className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {teamMembers.map(({ name, username, avatarId }) => (
            <li key={username}>
              <a
                href={`https://github.com/${username}`}
                target="_blank"
                rel="noreferrer"
                className={`group flex items-center gap-4 sm:gap-5 ${commonStyles.focus}`}
              >
                <img
                  src={`https://avatars.githubusercontent.com/u/${avatarId}?s=160&v=4`}
                  alt=""
                  width={104}
                  height={104}
                  className="size-[80px] shrink-0 rounded-full object-cover sm:size-[104px]"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[19px] leading-snug font-semibold group-hover:underline [overflow-wrap:anywhere]">{name}</h2>
                  {name !== username && (
                    <p className="mt-1 text-[14px] font-medium text-[#1d4ed8] [overflow-wrap:anywhere]">@{username}</p>
                  )}
                </div>
                <span aria-hidden="true" className="shrink-0 text-[17px] text-[#64748b]">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
