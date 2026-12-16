import { useEffect, useState, type ReactNode } from 'react'
import { Link, useHref, useNavigate } from 'react-router'
import TeamAvatar from '../components/team/TeamAvatar'
import ProfileImageEditor, {
  type SaveProfileImage,
} from '../components/settings/ProfileImageEditor'
import { commonStyles } from '../components/common/styles'
import NavigationHeader from '../components/layout/NavigationHeader'
import { useSignedInNavigationLinks } from '../components/layout/navigationLinks'
import { ProjectCard } from '../components/project'
import { ApiError, getApiErrorMessage } from '../services/api'
import {
  getCachedUser,
  getCurrentUser,
  logout,
  saveProfileAvatar,
  type AuthUser,
} from '../services/auth'
import { formatUpdatedLabel } from '../components/project/formatUpdatedLabel'
import type { ProjectListItem } from './ProjectListPage'
import { getTeamProjects, resolveProjectMediaUrl } from '../services/projects'
import { getTeams, type ApiTeam } from '../services/teams'

type MyTeam = Pick<ApiTeam, 'id' | 'name' | 'description' | 'memberCount' | 'avatarUrl' | 'role'>
export type MyProject = ProjectListItem & {
  teamId: string
  serverProject?: boolean
  draftVideo?: { name: string; url: string; shared: boolean }
}
export type MyNotification = {
  id: string
  projectId: string
  projectName: string
  author: string
  message: string
  timeLabel: string
  unread: boolean
}

const roles = { LEADER: '팀장', DEPUTY: '부팀장', MEMBER: '팀원' }
const panel = 'rounded-[12px] border border-[var(--theme-border,#e4e8ef)] bg-[var(--theme-surface,#fff)]'
const linkStyle = `rounded-sm text-[14px] font-semibold text-[var(--theme-link,#2864e9)] hover:underline ${commonStyles.focus}`

function DashboardSection({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section>
      <div className="mb-[14px] flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[21px] font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function EmptyState({ children }: { children: ReactNode }) {
  return <p className={`${panel} px-5 py-8 text-center text-[14px] text-[var(--theme-muted,#646e7c)]`}>{children}</p>
}

export function MyPageView({
  user,
  teams,
  projects,
  projectsTitle = '진행 중인 프로젝트',
  notifications,
  loading = false,
  error,
  onRetry,
  onLogout,
  onRead,
  onSaveAvatar,
}: {
  user: AuthUser | null
  teams: MyTeam[]
  projects: MyProject[]
  projectsTitle?: string
  notifications?: MyNotification[]
  loading?: boolean
  error?: string
  onRetry?: () => void
  onLogout: () => void
  onRead?: (id: string) => void
  onSaveAvatar?: SaveProfileImage
}) {
  const navigate = useNavigate()
  const homeHref = useHref('/teams')
  const profileHref = useHref('/mypage')
  const settingsHref = useHref('/settings')
  const loginHref = useHref('/login')
  const userName = user?.nickname || user?.username || '사용자'
  const newCount = notifications?.filter(({ unread }) => unread).length ?? 0
  const headerProps = { homeHref, links: useSignedInNavigationLinks(), sticky: true }

  return (
    <div className="min-h-svh bg-[var(--theme-canvas,#f5f6f8)] text-[var(--theme-text,#171a21)]">
      {user ? (
        <NavigationHeader
          {...headerProps}
          auth="signedIn"
          userName={userName}
          email={user.email}
          avatarUrl={user.avatarUrl}
          profileHref={profileHref}
          settingsHref={settingsHref}
          onLogout={onLogout}
        />
      ) : (
        <NavigationHeader {...headerProps} auth="guest" loginHref={loginHref} />
      )}

      <div className="mx-auto max-w-[1372px] px-5 pt-[36px] pb-[56px] md:px-[clamp(24px,4vw,60px)]">
        <header className="mb-[26px] space-y-[8px]">
          <h1 className="text-[32px] leading-tight font-bold">마이페이지</h1>
          <p className="text-[15px] text-[var(--theme-muted,#646e7c)]">
            {notifications
              ? '내 팀, 프로젝트와 새 의견을 확인하세요.'
              : '내 팀과 진행 중인 프로젝트를 확인하세요.'}
          </p>
        </header>

        <section
          aria-label="내 프로필"
          className={`${panel} mb-[28px] flex flex-wrap items-center gap-[18px] px-[24px] py-[22px]`}
        >
          <ProfileImageEditor
            avatarUrl={user?.avatarUrl}
            initial={Array.from(userName)[0]}
            onSave={onSaveAvatar}
            className="size-[62px] text-[26px]"
          />
          <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
            <h2 className="text-[21px] leading-tight font-bold">{userName}</h2>
            {user?.email && <p className="mt-1 text-[14px] text-[var(--theme-muted,#646e7c)]">{user.email}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/settings/profile"
              className={`${linkStyle} border border-[var(--theme-border,#e4e8ef)] px-4 py-2`}
            >
              프로필 보기
            </Link>
          </div>
        </section>

        <div
          className={
            notifications ? 'grid gap-[28px] lg:grid-cols-[minmax(0,1fr)_minmax(290px,360px)]' : ''
          }
        >
          <div className="min-w-0 space-y-[28px]">
            {loading && (
              <p role="status" className="text-[14px] text-[var(--theme-muted,#646e7c)]">
                팀과 프로젝트를 불러오는 중입니다.
              </p>
            )}
            {error && (
              <div
                className={`${panel} flex flex-wrap items-center justify-between gap-3 p-4 text-[14px]`}
              >
                <p role="alert">{error}</p>
                <button type="button" className={linkStyle} onClick={onRetry}>
                  다시 시도
                </button>
              </div>
            )}
            <DashboardSection
              title="참여 팀"
              action={
                <Link to="/teams" className={linkStyle}>
                  전체 팀 보기
                </Link>
              }
            >
              {teams.length > 0 ? (
                <ul className={`${panel} divide-y divide-[var(--theme-border,#edf0f4)]`}>
                  {teams.map((team) => (
                    <li key={team.id}>
                      <Link
                        to={`/teams/${encodeURIComponent(team.id)}/projects`}
                        state={{ teamName: team.name }}
                        className={`flex items-center gap-3 rounded-[12px] px-4 py-4 hover:bg-[var(--theme-hover,#f8faff)] ${commonStyles.focus}`}
                      >
                        <TeamAvatar
                          src={team.avatarUrl}
                          className="size-[40px] shrink-0 rounded-full object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-[16px] font-semibold">{team.name}</h3>
                          {team.description && (
                            <p className="truncate text-[13px] text-[var(--theme-muted,#646e7c)]">
                              {team.description}
                            </p>
                          )}
                        </div>
                        <p className="shrink-0 text-right text-[13px] text-[var(--theme-muted,#646e7c)]">
                          {roles[team.role]} · {team.memberCount}명
                        </p>
                        <span aria-hidden="true" className="text-[var(--theme-link,#2864e9)]">
                          ›
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                !loading && !error && <EmptyState>아직 참여 중인 팀이 없어요.</EmptyState>
              )}
            </DashboardSection>

            <DashboardSection title={projectsTitle}>
              {projects.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {projects.map(({ id, teamId, draftVideo, serverProject, ...project }) => (
                    <ProjectCard
                      key={`${teamId}:${id}`}
                      {...project}
                      className="w-full"
                      onOpen={() =>
                        serverProject
                          ? navigate(`/projects/${encodeURIComponent(id)}/work`)
                          : navigate(`/projects/work?project=${encodeURIComponent(id)}`, {
                              state: { draftVideo, projectName: project.name },
                            })
                      }
                    />
                  ))}
                </div>
              ) : (
                !loading && !error && <EmptyState>표시할 프로젝트가 없어요.</EmptyState>
              )}
            </DashboardSection>
          </div>

          {notifications && (
            <DashboardSection
              title="새 알림"
              action={
                newCount > 0 && (
                  <span className="rounded-md bg-[var(--theme-selected,#edf2ff)] px-2 py-1 text-[13px] font-semibold text-[var(--theme-link,#2864e9)]">
                    읽지 않음 {newCount}개
                  </span>
                )
              }
            >
              {notifications.length > 0 ? (
                <ul className={`${panel} divide-y divide-[var(--theme-border,#edf0f4)]`}>
                  {notifications.map((notice) => (
                    <li key={notice.id}>
                      <Link
                        to={`/projects/work?project=${encodeURIComponent(notice.projectId)}`}
                        state={{ projectName: notice.projectName }}
                        onClick={() => onRead?.(notice.id)}
                        className={`block rounded-[12px] px-4 py-4 hover:bg-[var(--theme-hover,#f8faff)] ${commonStyles.focus}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <p className="flex items-center gap-2 text-[14px] font-semibold">
                            {notice.unread && (
                              <span
                                aria-label="읽지 않음"
                                className="size-[7px] rounded-full bg-[#2864e9]"
                              />
                            )}
                            새 의견 · {notice.projectName}
                          </p>
                          <p className="text-[12px] text-[var(--theme-muted,#646e7c)]">{notice.timeLabel}</p>
                        </div>
                        <p className="mt-2 text-[14px] text-[var(--theme-muted,#475364)]">
                          {notice.author} · {notice.message}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState>새 알림이 없어요.</EmptyState>
              )}
            </DashboardSection>
          )}
        </div>
      </div>
    </div>
  )
}

type DashboardResult = {
  attempt: number
  user: AuthUser | null
  teams: ApiTeam[]
  projects: MyProject[]
  error?: string
}

export default function MyPage() {
  const navigate = useNavigate()
  const [cachedUser] = useState(getCachedUser)
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<DashboardResult | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      let user = cachedUser
      try {
        user = await getCurrentUser()
        if (controller.signal.aborted) return
        const { teams } = await getTeams()
        if (controller.signal.aborted) return
        const projectResults = await Promise.allSettled(
          teams.map(({ id }) => getTeamProjects(id, controller.signal)),
        )
        if (controller.signal.aborted) return
        const projects = projectResults.flatMap((response) => {
          if (response.status === 'rejected') {
            if (response.reason instanceof ApiError && response.reason.status === 401)
              throw response.reason
            return []
          }
          return response.value.projects
            .filter((project) => project.status === 'IN_PROGRESS')
            .map((project): MyProject => ({
              id: project.id,
              name: project.name,
              description: project.description ?? '',
              coverSrc: project.thumbnailUrl
                ? resolveProjectMediaUrl(project.thumbnailUrl)
                : undefined,
              status: 'inProgress',
              updatedLabel: formatUpdatedLabel(project.updatedAt),
              createdAt: project.createdAt,
              updatedAt: project.updatedAt,
              teamId: project.teamId,
              serverProject: true,
            }))
        })
        const error = projectResults.some(({ status }) => status === 'rejected')
          ? '일부 팀의 프로젝트 목록을 불러오지 못했습니다.'
          : undefined
        setResult({ attempt, user, teams, projects, error })
      } catch (error) {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && error.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        setResult({
          attempt,
          user,
          teams: [],
          projects: [],
          error: getApiErrorMessage(error, '팀과 프로젝트를 불러오지 못했습니다.'),
        })
      }
    }
    void load()
    return () => {
      controller.abort()
    }
  }, [attempt, cachedUser, navigate])

  const loadedUser = result?.user
  const user = loadedUser ?? cachedUser
  const teams = result?.teams ?? []
  const visibleProjects = [...(result?.projects ?? [])].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  )

  const handleLogout = async () => {
    try {
      await logout()
    } finally {
      navigate('/login', { replace: true })
    }
  }
  return (
    <MyPageView
      user={user}
      onSaveAvatar={
        loadedUser
          ? async (file, uploadedUrl, onUploaded) => {
              const updated = await saveProfileAvatar(
                loadedUser.nickname,
                file,
                uploadedUrl,
                onUploaded,
              )
              setResult((current) =>
                current?.user?.id === updated.id ? { ...current, user: updated } : current,
              )
            }
          : undefined
      }
      teams={teams}
      projects={visibleProjects}
      loading={result?.attempt !== attempt}
      error={result?.attempt === attempt ? result.error : undefined}
      onRetry={() => setAttempt(attempt + 1)}
      onLogout={() => void handleLogout().catch(() => {})}
    />
  )
}
