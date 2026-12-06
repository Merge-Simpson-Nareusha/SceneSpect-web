import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import NavigationHeader from '../components/layout/NavigationHeader'
import { SIGNED_IN_NAVIGATION_LINKS } from '../components/layout/navigationLinks'
import ProjectCreateDialog, {
  type ProjectCreateInput,
} from '../components/project/ProjectCreateDialog'
import { ProjectCard, type ProjectCardProps } from '../components/project'
import { formatUpdatedLabel } from '../components/project/formatUpdatedLabel'
import type { ProjectStatus } from '../components/project/projectStatuses'
import TeamCreateButton from '../components/team/TeamCreateButton'
import TeamSortButton from '../components/team/TeamSortButton'
import type { TeamSort } from '../components/team/types'
import { commonStyles } from '../components/common/styles'
import { getCachedUser, logout } from '../services/auth'
import { getTeam, type ApiTeamMember, type ApiTeamRole } from '../services/teams'
import ErrorPage from './ErrorPage'
import { ApiError, getApiErrorKind, getApiErrorMessage } from '../services/api'
import type { PageErrorKind } from '../services/errors'
import { getLocalProject, setLocalProject, type LocalProject } from '../services/localProjects'
import {
  createTeamProject,
  grantProjectPermission,
  getTeamProjects,
  resolveProjectMediaUrl,
  uploadProjectImage,
  uploadProjectVideo,
  type ApiProject,
  type ApiProjectStatus,
} from '../services/projects'
import styles from './ProjectListPage.module.css'

export type ProjectListItem = Pick<
  ProjectCardProps,
  'name' | 'description' | 'status' | 'updatedLabel' | 'coverSrc' | 'videoSrc'
> & { id: string } & { createdAt: string; updatedAt: string }

const gridClassName =
  'grid grid-cols-1 justify-items-center gap-x-[30px] gap-y-[40px] min-[1010px]:grid-cols-2 min-[1280px]:grid-cols-3'

type ProjectListViewProps = {
  teamName: string
  teamId?: string
  teamRole?: ApiTeamRole
  currentUserId?: string
  previewMembers?: ApiTeamMember[]
  projects: ProjectListItem[]
  onOpenProject: (id: string) => void
  onCreateProject?: (input: ProjectCreateInput) => void | Promise<void>
  loading?: boolean
  error?: string
  onRetry?: () => void
}

export function ProjectListView({
  teamName,
  teamId,
  teamRole,
  currentUserId,
  previewMembers,
  projects,
  onOpenProject,
  onCreateProject,
  loading = false,
  error,
  onRetry,
}: ProjectListViewProps) {
  const [sort, setSort] = useState<TeamSort>('recent')
  const [previousSort, setPreviousSort] = useState<TeamSort | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const sortTimer = useRef<number | undefined>(undefined)
  const sortedProjects = (order: TeamSort) =>
    order === 'recent'
      ? projects
      : [...projects].sort((left, right) => {
          if (order === 'name') return left.name.localeCompare(right.name, 'ko')
          if (order === 'created') return Date.parse(right.createdAt) - Date.parse(left.createdAt)
          return Date.parse(right.updatedAt) - Date.parse(left.updatedAt)
        })
  const currentProjects = sortedProjects(sort)

  useEffect(() => () => window.clearTimeout(sortTimer.current), [])

  const changeSort = (nextSort: TeamSort) => {
    if (nextSort === sort) return
    window.clearTimeout(sortTimer.current)
    if (projects.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPreviousSort(sort)
      sortTimer.current = window.setTimeout(() => setPreviousSort(null), 280)
    } else {
      setPreviousSort(null)
    }
    setSort(nextSort)
  }

  return (
    <>
      <main className="mx-auto min-h-[calc(100svh-80px)] w-full max-w-[1512px] px-5 pb-16 text-[var(--theme-text,#16181d)] lg:px-[40px]">
        <header className="flex flex-wrap items-center justify-between gap-4 py-4 sm:py-6">
          <h1 className="text-[28px] font-semibold tracking-[-0.04em] sm:text-[32px]">
            {teamName}
          </h1>
          <div className="flex flex-wrap items-center justify-end gap-3 sm:gap-4">
            <TeamSortButton
              value={sort}
              onChange={changeSort}
              label="프로젝트"
              showSelectedLabel
              showModified
            />
            <TeamCreateButton onClick={() => setCreateOpen(true)}>새 프로젝트</TeamCreateButton>
          </div>
        </header>

        {error && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--theme-danger-border,#fecaca)] bg-[var(--theme-danger-surface,#fef2f2)] px-4 py-3 text-[14px] text-[var(--theme-danger,#b42318)]">
            <p role="alert">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className={`rounded-[6px] border border-[var(--theme-danger-border,#fca5a5)] px-3 py-1.5 font-semibold hover:bg-[var(--theme-surface,#fff)] ${commonStyles.focus}`}
              >
                다시 시도
              </button>
            )}
          </div>
        )}

        {loading ? (
          <p
            role="status"
            className="rounded-[12px] border border-[var(--theme-border,#e4e7eb)] px-5 py-16 text-center text-[15px] text-[var(--theme-muted,#6b7280)]"
          >
            프로젝트를 불러오는 중입니다.
          </p>
        ) : projects.length > 0 ? (
          <div className="grid">
            {previousSort && (
              <div inert className={`${gridClassName} ${styles.fadeOut} col-start-1 row-start-1`}>
                {sortedProjects(previousSort).map((project) => (
                  <ProjectCard
                    key={project.id}
                    {...project}
                    onOpen={() => onOpenProject(project.id)}
                  />
                ))}
              </div>
            )}
            <div
              className={`${gridClassName} ${previousSort ? styles.fadeIn : ''} col-start-1 row-start-1`}
            >
              {currentProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  {...project}
                  onOpen={() => onOpenProject(project.id)}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-[12px] border border-[var(--theme-border,#e4e7eb)] px-5 py-16 text-center">
            <h2 className="text-[20px] font-semibold">아직 프로젝트가 없습니다.</h2>
            <p className="mt-2 text-[15px] text-[var(--theme-muted,#6b7280)]">
              새 프로젝트를 만들면 이곳에서 확인할 수 있습니다.
            </p>
          </div>
        )}
      </main>
      {createOpen && (
        <ProjectCreateDialog
          open
          teamId={teamId}
          teamRole={teamRole}
          currentUserId={currentUserId}
          previewMembers={previewMembers}
          onClose={() => setCreateOpen(false)}
          onCreate={onCreateProject}
        />
      )}
    </>
  )
}

function ProjectListPageContent({ teamId }: { teamId?: string }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [teamName, setTeamName] = useState(
    () => (location.state as { teamName?: string } | null)?.teamName ?? '프로젝트 목록',
  )
  const [teamRole, setTeamRole] = useState<ApiTeamRole>()
  const [failedGrants, setFailedGrants] = useState<
    Array<{
      projectId: string
      projectName: string
      memberIds: string[]
    }>
  >([])
  const [retryingProjectId, setRetryingProjectId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')
  const [pageErrorKind, setPageErrorKind] = useState<PageErrorKind | null>(null)
  const [loading, setLoading] = useState(Boolean(teamId))
  const [reloadKey, setReloadKey] = useState(0)
  const user = getCachedUser()
  const draftKey = `${user?.id ?? 'guest'}:${teamId ?? ''}`
  const [projects, setProjects] = useState<ApiProject[]>([])

  const projectCards: ProjectListItem[] = projects.map((project) => ({
    id: project.id,
    name: project.name,
    description: project.description,
    status: toProjectStatus(project.status),
    coverSrc: project.thumbnailUrl ? resolveProjectMediaUrl(project.thumbnailUrl) : undefined,
    videoSrc: project.thumbnailUrl ? undefined : resolveProjectMediaUrl(project.videoUrl),
    updatedLabel: formatUpdatedLabel(project.updatedAt),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  }))

  const createProject = async ({
    name,
    description,
    video,
    thumbnail,
    visibility,
    selectedMemberIds,
  }: ProjectCreateInput) => {
    if (!teamId) throw new Error('팀 정보를 찾을 수 없습니다.')
    if (visibility === 'members' && teamRole !== 'LEADER' && teamRole !== 'DEPUTY') {
      throw new Error('선택한 멤버 공개는 팀장과 부팀장만 설정할 수 있습니다.')
    }
    let uploadedVideo: Awaited<ReturnType<typeof uploadProjectVideo>>
    try {
      uploadedVideo = await uploadProjectVideo(video)
    } catch (reason) {
      throw new Error(`영상 업로드 실패: ${getApiErrorMessage(reason, '다시 시도해 주세요.')}`, {
        cause: reason,
      })
    }
    let uploadedImage: Awaited<ReturnType<typeof uploadProjectImage>> | undefined
    if (thumbnail) {
      try {
        uploadedImage = await uploadProjectImage(thumbnail)
      } catch (reason) {
        throw new Error(
          `썸네일 업로드 실패: ${getApiErrorMessage(reason, '다시 시도해 주세요.')}`,
          {
            cause: reason,
          },
        )
      }
    }
    let project: ApiProject
    try {
      const response = await createTeamProject(teamId, {
        name,
        description,
        videoUrl: resolveProjectMediaUrl(uploadedVideo.url),
        videoFileName: uploadedVideo.fileName || video.name,
        thumbnailUrl: uploadedImage ? resolveProjectMediaUrl(uploadedImage.url) : undefined,
        visibility: visibility === 'members' ? 'SELECTED' : 'TEAM',
      })
      project = response.project
    } catch (reason) {
      throw new Error(`프로젝트 생성 실패: ${getApiErrorMessage(reason, '다시 시도해 주세요.')}`, {
        cause: reason,
      })
    }
    setProjects((current) => [project, ...current])
    rememberProject(project, draftKey, video.name)
    if (visibility === 'members') {
      const results = await Promise.allSettled(
        selectedMemberIds.map((userId) => grantProjectPermission(project.id, userId)),
      )
      const memberIds = selectedMemberIds.filter((_, index) => results[index].status === 'rejected')
      if (memberIds.length) {
        setFailedGrants((current) => [
          ...current,
          { projectId: project.id, projectName: project.name, memberIds },
        ])
      }
    }
  }

  const retryFailedGrants = async (entry: (typeof failedGrants)[number]) => {
    setRetryingProjectId(entry.projectId)
    try {
      const results = await Promise.allSettled(
        entry.memberIds.map((userId) => grantProjectPermission(entry.projectId, userId)),
      )
      const memberIds = entry.memberIds.filter((_, index) => results[index].status === 'rejected')
      setFailedGrants((current) =>
        current.flatMap((item) =>
          item.projectId !== entry.projectId
            ? [item]
            : memberIds.length
              ? [{ ...item, memberIds }]
              : [],
        ),
      )
    } finally {
      setRetryingProjectId(null)
    }
  }

  useEffect(() => {
    if (!teamId) return
    let active = true
    getTeamProjects(teamId)
      .then(
        ({ projects: loaded }) => {
          if (active) setProjects(loaded)
        },
        (reason: unknown) => {
          if (!active) return
          if (reason instanceof ApiError && reason.status === 401) {
            navigate('/session-expired', { replace: true })
            return
          }
          const kind = getApiErrorKind(reason)
          if (kind !== 'request' && kind !== 'sessionExpired') setPageErrorKind(kind)
          setListError(getApiErrorMessage(reason, '프로젝트 목록을 불러오지 못했습니다.'))
        },
      )
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [navigate, reloadKey, teamId])

  useEffect(() => {
    let active = true
    if (!teamId) return
    getTeam(teamId).then(
      ({ team }) => {
        if (active) {
          setTeamName(team.name)
          setTeamRole(team.role)
        }
      },
      (reason: unknown) => {
        if (!active) return
        if (reason instanceof ApiError && reason.status === 401) {
          navigate('/session-expired', { replace: true })
          return
        }
        const kind = getApiErrorKind(reason)
        if (kind !== 'request' && kind !== 'sessionExpired') setPageErrorKind(kind)
        setError(getApiErrorMessage(reason, '팀 정보를 불러오지 못했습니다.'))
      },
    )
    return () => {
      active = false
    }
  }, [navigate, teamId])

  useEffect(() => {
    let active = true
    let fetching = false
    const refresh = async () => {
      if (fetching || document.visibilityState !== 'visible') return
      fetching = true
      if (teamId) {
        try {
          const { projects: loaded } = await getTeamProjects(teamId)
          if (active) setProjects(loaded)
        } catch (reason) {
          if (active) console.error('[API] 프로젝트 목록을 새로고침하지 못했습니다.', reason)
        }
      }
      fetching = false
    }
    const intervalId = window.setInterval(() => void refresh(), 5000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      active = false
      window.clearInterval(intervalId)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [teamId])

  const handleLogout = async () => {
    try {
      await logout()
    } catch (logoutError) {
      setError('로그아웃에 실패했습니다. 계정 메뉴에서 다시 시도해 주세요.')
      throw logoutError
    }
    navigate('/login', { replace: true })
  }

  if (pageErrorKind) {
    return <ErrorPage kind={pageErrorKind} onRetry={() => window.location.reload()} />
  }

  return (
    <div className="min-h-svh bg-[var(--theme-surface,#fff)]">
      <NavigationHeader
        sticky
        auth="signedIn"
        userName={user?.nickname ?? ''}
        email={user?.email ?? ''}
        profileHref="/mypage"
        settingsHref="/settings"
        onLogout={handleLogout}
        homeHref="/teams"
        links={SIGNED_IN_NAVIGATION_LINKS}
      />
      {error && (
        <p role="alert" className="mx-auto max-w-[1372px] px-5 py-8 text-[var(--theme-danger,#b42318)]">
          {error}
        </p>
      )}
      {failedGrants.map((entry) => (
        <div
          key={entry.projectId}
          role="alert"
          className="mx-auto flex max-w-[1372px] flex-wrap items-center gap-3 px-5 py-4 text-[14px] text-[var(--theme-danger,#b42318)]"
        >
          <span>
            {entry.projectName} 프로젝트는 생성됐지만 {entry.memberIds.length}명의 접근 권한을
            저장하지 못했습니다.
          </span>
          <button
            type="button"
            disabled={retryingProjectId === entry.projectId}
            onClick={() => retryFailedGrants(entry)}
            className="rounded-[7px] border border-current px-3 py-1 font-semibold disabled:opacity-50"
          >
            {retryingProjectId === entry.projectId ? '다시 시도 중...' : '권한 다시 저장'}
          </button>
        </div>
      ))}
      {listError ? (
        <main className="mx-auto max-w-[1372px] px-5 py-16 text-center text-[var(--theme-text,#16181d)]">
          <p role="alert">{listError}</p>
          <button
            type="button"
            onClick={() => {
              setListError('')
              setLoading(true)
              setReloadKey((key) => key + 1)
            }}
            className="mt-4 cursor-pointer rounded-[7px] border border-[var(--theme-border,#e3e6eb)] px-5 py-2.5 text-[14px] font-semibold"
          >
            다시 시도
          </button>
        </main>
      ) : loading ? (
        <main
          className="mx-auto max-w-[1372px] px-5 py-16 text-center text-[var(--theme-muted,#6b7280)]"
          role="status"
        >
          프로젝트 목록을 불러오는 중입니다.
        </main>
      ) : (
        <ProjectListView
          teamName={teamName}
          teamId={teamId}
          teamRole={teamRole}
          currentUserId={user?.id}
          projects={projectCards}
          onCreateProject={createProject}
          onOpenProject={(id) => {
            const project = projects.find((item) => item.id === id)
            if (!project) return
            const local = rememberProject(project, draftKey)
            navigate(`/projects/${encodeURIComponent(project.id)}/work`, {
              state: {
                draftVideo: { name: local.videoName, url: local.videoUrl, shared: true },
                projectId: project.id,
                serverBacked: true,
                teamKey: draftKey,
                teamName,
                listPath: teamId ? `/teams/${teamId}/projects` : '/teams',
              },
            })
          }}
        />
      )}
    </div>
  )
}

export default function ProjectListPage() {
  const { teamId } = useParams()
  return <ProjectListPageContent key={teamId} teamId={teamId} />
}

function rememberProject(project: ApiProject, teamKey: string, videoName = project.name) {
  const cached = getLocalProject(teamKey, project.id)
  const local: LocalProject = {
    id: project.id,
    name: project.name,
    description: project.description,
    videoName: cached?.videoName ?? videoName,
    videoUrl: resolveProjectMediaUrl(project.videoUrl),
    status: toProjectStatus(project.status),
    updatedLabel: formatUpdatedLabel(project.updatedAt),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    coverSrc: project.thumbnailUrl ? resolveProjectMediaUrl(project.thumbnailUrl) : undefined,
  }
  setLocalProject(teamKey, local)
  return local
}

function toProjectStatus(status: ApiProjectStatus): ProjectStatus {
  if (status === 'PAUSED') return 'paused'
  if (status === 'COMPLETED') return 'completed'
  return 'inProgress'
}
