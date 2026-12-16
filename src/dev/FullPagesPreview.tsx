import { useEffect, useRef, useState } from 'react'
import {
  HashRouter,
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useHref,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router'
import NavigationHeader from '../components/layout/NavigationHeader'
import { useSignedInNavigationLinks } from '../components/layout/navigationLinks'
import type { ProjectCreateInput } from '../components/project/ProjectCreateDialog'
import { TeamCard, TeamCreateDialog, TeamListHeader, type TeamSort } from '../components/team'
import LoginPage from '../pages/LoginPage'
import { MyPageView, type MyProject } from '../pages/MyPage'
import PasswordChangePage from '../pages/PasswordChangePage'
import PasswordResetPage from '../pages/PasswordResetPage'
import { PersonalSettingsView } from '../pages/PersonalSettingsPage'
import { ProjectListView } from '../pages/ProjectListPage'
import ProjectWorkPage from '../pages/ProjectWorkPage'
import SignupPage from '../pages/SignupPage'
import { useOpenTutorial } from '../components/tutorial/tutorialContext'
import TutorialProvider from '../components/tutorial/TutorialProvider'
import type { ApiTeam } from '../services/teams'
import {
  previewSignupRequests,
  sampleNotifications,
  sampleProjects,
  sampleReviews,
  sampleTeams,
  sampleUser,
} from './fullPreviewData'

const settingsLinks = {
  account: '/settings',
  profile: '/settings/profile',
  display: '/settings/display',
  service: '/settings/service',
}
const pages = [
  ['로그인', '/login'],
  ['회원가입', '/signup'],
  ['비밀번호 찾기', '/password/forgot'],
  ['새 비밀번호 설정', '/password/reset?token=preview'],
  ['팀 목록', '/teams'],
  ['프로젝트 목록', '/teams/studio/projects'],
  ['프로젝트 작업', '/projects/work?project=intro'],
  ['마이페이지', '/mypage'],
  ['개인 설정', '/settings'],
  ['계정 비밀번호 변경', '/settings/password'],
  ['프로필', '/settings/profile'],
  ['화면 설정', '/settings/display'],
  ['서비스 정보', '/settings/service'],
]

function PreviewHeader({ onLogout }: { onLogout: () => void }) {
  const homeHref = useHref('/teams')
  const profileHref = useHref('/mypage')
  const settingsHref = useHref('/settings')
  const links = useSignedInNavigationLinks()
  return (
    <NavigationHeader
      sticky
      auth="signedIn"
      userName={sampleUser.nickname}
      email={sampleUser.email}
      homeHref={homeHref}
      profileHref={profileHref}
      settingsHref={settingsHref}
      links={links}
      onLogout={onLogout}
    />
  )
}

function TeamListPreview({
  teams,
  user,
  onCreate,
  onLogout,
}: {
  teams: ApiTeam[]
  user: typeof sampleUser & { avatarUrl?: string }
  onCreate: (input: Pick<ApiTeam, 'name' | 'description'>) => void
  onLogout: () => void
}) {
  const navigate = useNavigate()
  const [sort, setSort] = useState<TeamSort>('recent')
  const [createOpen, setCreateOpen] = useState(false)
  const exampleMemberNames = ['이서윤', '박준호', '최유진', '정민재']
  const visibleTeams = [...teams].sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name, 'ko')
    return sort === 'created'
      ? b.createdAt.localeCompare(a.createdAt)
      : b.updatedAt.localeCompare(a.updatedAt)
  })

  return (
    <>
      <PreviewHeader onLogout={onLogout} />
      <main className="mx-auto max-w-[1512px] pb-12">
        <TeamListHeader
          sort={sort}
          onSortChange={setSort}
          onCreate={() => setCreateOpen(true)}
          className="max-md:px-5"
        />
        <div className="grid justify-items-center gap-x-[64px] gap-y-8 px-5 min-[1004px]:grid-cols-2 min-[1468px]:grid-cols-3 md:px-[70px]">
          {visibleTeams.map((team) => (
            <TeamCard
              key={team.id}
              name={team.name}
              description={team.description}
              memberCount={team.memberCount}
              role={team.role === 'LEADER' ? '팀장' : '팀원'}
              members={[
                { id: user.id, name: user.nickname, avatarSrc: user.avatarUrl },
                ...exampleMemberNames
                  .slice(0, team.memberCount - 1)
                  .map((name) => ({ id: name, name })),
              ]}
              onOpen={() => navigate(`/teams/${encodeURIComponent(team.id)}/projects`)}
              onSettings={() => window.location.assign(
                document.documentElement.dataset.colorScheme === 'dark'
                  ? '?preview=team&theme=dark'
                  : '?preview=team',
              )}
            />
          ))}
        </div>
      </main>
      <TeamCreateDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={onCreate}
      />
    </>
  )
}

function ProjectListPreview({
  teams,
  projects,
  onCreate,
  onLogout,
}: {
  teams: ApiTeam[]
  projects: MyProject[]
  onCreate: (teamId: string, input: ProjectCreateInput) => void
  onLogout: () => void
}) {
  const { teamId } = useParams()
  const navigate = useNavigate()
  const team = teams.find(({ id }) => id === teamId)
  if (!team) return <Navigate to="/teams" replace />
  return (
    <>
      <PreviewHeader onLogout={onLogout} />
      <ProjectListView
        key={team.id}
        teamName={team.name}
        projects={projects.filter((project) => project.teamId === team.id)}
        onCreateProject={(input) => onCreate(team.id, input)}
        onOpenProject={(id) => navigate(`/projects/work?project=${encodeURIComponent(id)}`)}
      />
    </>
  )
}

function ProjectWorkPreview({
  projects,
  onLogout,
}: {
  projects: MyProject[]
  onLogout: () => void
}) {
  const [params] = useSearchParams()
  const id = params.get('project') ?? 'intro'
  const project = projects.find((item) => item.id === id)
  return (
    <ProjectWorkPage
      key={id}
      account={{ user: sampleUser, onLogout }}
      initialIssues={sampleReviews[id]}
      initialDraft={project?.draftVideo}
      projectName={project?.name}
    />
  )
}

function SettingsPreview({
  onLogout,
  user,
  onAvatarSave,
  onNicknameSave,
}: {
  onLogout: () => void
  user: typeof sampleUser
  onAvatarSave: (file: File) => Promise<void>
  onNicknameSave: (nickname: string) => Promise<void>
}) {
  const { section } = useParams()
  const navigate = useNavigate()
  const openTutorial = useOpenTutorial()
  const homeHref = useHref('/teams')
  return (
    <PersonalSettingsView
      section={section}
      user={user}
      profileActions={{ busy: false, saveAvatar: onAvatarSave, saveNickname: onNicknameSave }}
      links={settingsLinks}
      homeHref={homeHref}
      myPagePath="/mypage"
      passwordHref="/settings/password"
      teamsHref="/teams"
      loadTerms={previewSignupRequests.getSignupTerms}
      onOpenTutorial={() => {
        navigate('/teams')
        openTutorial()
      }}
      onLogout={onLogout}
    />
  )
}

function PreviewScreens() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const openTutorial = useOpenTutorial()
  const [teams, setTeams] = useState(sampleTeams)
  const [projects, setProjects] = useState(sampleProjects)
  const [notifications, setNotifications] = useState(sampleNotifications)
  const [previewUser, setPreviewUser] = useState<typeof sampleUser & { avatarUrl?: string }>(
    sampleUser,
  )
  const objectUrls = useRef(new Set<string>())
  useEffect(() => {
    const urls = objectUrls.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  useEffect(() => {
    if (pathname === '/teams' && new URLSearchParams(search).get('tutorial') === '1') {
      navigate('/teams', { replace: true })
      openTutorial()
    }
  }, [navigate, openTutorial, pathname, search])

  const onLogout = () => navigate('/login', { replace: true })
  const saveAvatar = async (file: File) => {
    const avatarUrl = URL.createObjectURL(file)
    if (previewUser.avatarUrl && objectUrls.current.delete(previewUser.avatarUrl)) {
      URL.revokeObjectURL(previewUser.avatarUrl)
    }
    objectUrls.current.add(avatarUrl)
    setPreviewUser((current) => ({ ...current, avatarUrl }))
  }
  const createTeam = ({ name, description }: Pick<ApiTeam, 'name' | 'description'>) => {
    const now = new Date().toISOString()
    setTeams((previous) => [
      {
        id: crypto.randomUUID(),
        name,
        description,
        memberCount: 1,
        role: 'LEADER',
        createdAt: now,
        updatedAt: now,
        youtubeUrl: '',
        guideline: '',
      },
      ...previous,
    ])
  }
  const createProject = (
    teamId: string,
    { name, description, video, thumbnail }: ProjectCreateInput,
  ) => {
    const now = new Date().toISOString()
    const url = URL.createObjectURL(video)
    objectUrls.current.add(url)
    const coverSrc = thumbnail ? URL.createObjectURL(thumbnail) : undefined
    if (coverSrc) objectUrls.current.add(coverSrc)
    setProjects((previous) => [
      {
        id: crypto.randomUUID(),
        teamId,
        name,
        description,
        status: 'inProgress',
        updatedLabel: '방금 수정됨',
        createdAt: now,
        updatedAt: now,
        coverSrc,
        draftVideo: { name: video.name, url, shared: true },
      },
      ...previous,
    ])
  }

  return (
    <>
      <div className="border-b border-[var(--theme-border,#e4e8ef)] bg-[var(--theme-canvas,#f5f6f8)] px-5 py-3 text-[14px]">
        <div className="mx-auto max-w-[1372px]">
          <nav aria-label="미리보기 화면 선택" className="flex flex-wrap gap-1">
            {pages.map(([label, route]) => (
              <NavLink
                key={route}
                end
                to={route}
                className={({ isActive }) =>
                  `rounded-md px-2.5 py-1.5 hover:bg-[var(--theme-hover,#fff)] ${isActive ? 'bg-[var(--theme-surface,#fff)] font-semibold text-[var(--theme-link,#2864e9)]' : 'text-[var(--theme-muted,#475364)]'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          {pathname === '/login' && (
            <p className="mt-2 text-[var(--theme-muted,#646e7c)]">
              샘플 이메일과 비밀번호로 진행하거나{' '}
              <Link to="/mypage" className="text-[var(--theme-link,#2864e9)] underline">
                마이페이지
              </Link>
              를 바로 열 수 있어요.
            </p>
          )}
          {pathname === '/signup' && (
            <p className="mt-2 text-[var(--theme-muted,#646e7c)]">
              샘플 정보로 회원가입을 진행하세요. 미리보기 인증 코드는 <strong>123456</strong>입니다.
            </p>
          )}
        </div>
      </div>
      <Routes>
        <Route
          path="/"
          element={
            <SignupPage requests={previewSignupRequests} onOpenTeams={() => navigate('/teams')} />
          }
        />
        <Route
          path="/signup"
          element={
            <SignupPage requests={previewSignupRequests} onOpenTeams={() => navigate('/teams')} />
          }
        />
        <Route
          path="/login"
          element={
            <LoginPage
              authenticate={async () => sampleUser}
              onPasswordReset={() => navigate('/password/forgot')}
            />
          }
        />
        <Route
          path="/password/forgot"
          element={
            <PasswordResetPage
              requestReset={async () => ({ message: '재설정 안내 화면을 확인했습니다.' })}
              onClose={() => navigate('/login')}
            />
          }
        />
        <Route
          path="/password/reset"
          element={<PasswordChangePage changePassword={async () => ({ reset: true })} />}
        />
        <Route
          path="/settings/password"
          element={<PasswordChangePage changeAuthenticatedPassword={async () => undefined} />}
        />
        <Route
          path="/teams"
          element={
            <TeamListPreview
              teams={teams}
              user={previewUser}
              onCreate={createTeam}
              onLogout={onLogout}
            />
          }
        />
        <Route
          path="/teams/:teamId/projects"
          element={
            <ProjectListPreview
              teams={teams}
              projects={projects}
              onCreate={createProject}
              onLogout={onLogout}
            />
          }
        />
        <Route
          path="/projects/work"
          element={<ProjectWorkPreview projects={projects} onLogout={onLogout} />}
        />
        <Route
          path="/mypage"
          element={
            <MyPageView
              user={previewUser}
              onSaveAvatar={saveAvatar}
              teams={teams}
              projects={projects.filter((project) => project.status === 'inProgress')}
              notifications={notifications}
              onLogout={onLogout}
              onRead={(id) =>
                setNotifications((current) =>
                  current.map((notice) =>
                    notice.id === id ? { ...notice, unread: false } : notice,
                  ),
                )
              }
            />
          }
        />
        <Route
          path="/settings/:section?"
          element={
            <SettingsPreview
              onLogout={onLogout}
              user={previewUser}
              onAvatarSave={saveAvatar}
              onNicknameSave={async (nickname) =>
                setPreviewUser((current) => ({ ...current, nickname }))
              }
            />
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  )
}

export default function FullPagesPreview() {
  return (
    <HashRouter>
      <TutorialProvider>
        <PreviewScreens />
      </TutorialProvider>
    </HashRouter>
  )
}
