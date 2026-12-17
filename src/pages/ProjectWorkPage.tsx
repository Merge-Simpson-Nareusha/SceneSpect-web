import {
  useEffect,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react'
import { Link, useHref, useLocation, useNavigate, useParams } from 'react-router'
import NavigationHeader from '../components/layout/NavigationHeader'
import { SIGNED_IN_NAVIGATION_LINKS } from '../components/layout/navigationLinks'
import VideoUploadProgress from '../components/project/VideoUploadProgress'
import uploadIcon from '../assets/icons/project-work/upload.svg'
import { commonStyles } from '../components/common/styles'
import {
  AIReviewCard,
  ProjectWorkSkeleton,
  ReviewListSkeleton,
  ThumbnailDropzone,
  VersionRow,
} from '../components/project-work'
import ProjectAnalysisReview from '../components/project-work/ProjectAnalysisReview'
import IssueCommentThread from '../components/project-work/IssueCommentThread'
import ReviewVideo from '../components/project-work/ReviewVideo'
import { formatTime } from '../components/project-work/formatTime'
import {
  isCommentPosition,
  positionPickerReducer,
} from '../components/project-work/issuePositions'
import IssueRow from '../components/project-work/IssueRow'
import PositionIcon from '../components/project-work/PositionIcon'
import ReviewActions from '../components/project-work/ReviewActions'
import playerStyles from '../components/project-work/ReviewPlayer.module.css'
import { ProjectSettingsDialog, type ProjectSettingsValue } from '../components/project-settings'
import type { ProjectDeletionAction } from '../components/project-settings/ProjectDeletionDialog'
import type { ProjectStatus } from '../components/project/projectStatuses'
import { getCachedUser, logout, type AuthUser } from '../services/auth'
import { ApiError, getApiErrorKind, getApiErrorMessage, getSessionSignal } from '../services/api'
import { getLocalProject, removeLocalProject, updateLocalProject } from '../services/localProjects'
import { forgetDeletedProjectCreation } from '../services/projectCreation'
import type { PageErrorKind } from '../services/errors'
import ErrorPage from './ErrorPage'
import {
  createVersionIssue,
  deleteProjectIssue,
  getVersionIssues,
  updateProjectIssue,
  type ApiIssueComment,
  type ApiProjectIssue,
  type CommentPosition,
} from '../services/projectIssues'
import {
  canUploadProjectMedia,
  checkProjectUploadPermission,
  createProjectVersion,
  deleteProject,
  downloadProjectVersion,
  getProject,
  getProjectVersion,
  getProjectVersions,
  getVersionChecklist,
  projectUploadHint,
  requestProjectDeletion,
  resolveProjectMediaUrl,
  saveVersionChecklist,
  updateProject,
  uploadProjectImage,
  uploadProjectVideo,
  type ApiChecklistItem,
  type ApiProject,
  type ApiProjectStatus,
  type ApiProjectVersion,
} from '../services/projects'
import { getTeam, getTeamMembers, type ApiTeamRole } from '../services/teams'

type LocalVideo = { name: string; url: string; shared?: boolean }
type WorkRouteState = {
  draftVideo?: LocalVideo
  projectId?: string
  serverBacked?: boolean
  teamKey?: string
  teamName?: string
  listPath?: string
}
export type ReviewIssue = {
  id: string
  time: number | null
  endMs?: number | null
  title: string
  description?: string
  author: string
  ownerId: string
  commentCount: number
  comments?: ApiIssueComment[]
  position?: CommentPosition | null
}

const toReviewIssue = (issue: ApiProjectIssue): ReviewIssue => ({
  id: issue.id,
  title: issue.title,
  description: issue.description,
  time: issue.startMs === null ? null : issue.startMs / 1000,
  endMs: issue.endMs,
  position: isCommentPosition(issue.position) ? issue.position : null,
  author: issue.authorNickname,
  ownerId: issue.createdBy,
  commentCount: issue.commentCount,
})

const byIssueTime = (a: ReviewIssue, b: ReviewIssue) =>
  (a.time ?? Number.MAX_SAFE_INTEGER) - (b.time ?? Number.MAX_SAFE_INTEGER)

const statusToApi: Record<ProjectStatus, ApiProjectStatus> = {
  inProgress: 'IN_PROGRESS',
  paused: 'PAUSED',
  completed: 'COMPLETED',
}
const statusFromApi: Record<ApiProjectStatus, ProjectStatus> = {
  IN_PROGRESS: 'inProgress',
  PAUSED: 'paused',
  COMPLETED: 'completed',
}

const workPageClassName = 'min-h-svh bg-[var(--theme-surface,#fff)] text-[var(--theme-text,#16181d)]'
const workMainClassName = 'mx-auto max-w-[1920px] px-4 pt-[18px] pb-[28px] sm:px-6 xl:px-8 2xl:px-10'
const workGridClassName =
  'grid items-start gap-6 min-[1100px]:grid-cols-[minmax(0,1fr)_clamp(300px,25vw,400px)] min-[1100px]:grid-rows-[auto_1fr]'

const formatIssueTime = (seconds: number | null) =>
  seconds === null ? '시점 없음' : formatTime(seconds)

const measureIssueMarker = (card: HTMLSpanElement | null) => {
  const trigger = card?.parentElement
  if (!card || !trigger) return

  const update = () => {
    const { width, height } = getComputedStyle(card)
    const cardWidth = Number.parseFloat(width)
    const cardHeight = Number.parseFloat(height)
    const markerSize = Number.parseFloat(getComputedStyle(trigger).width) * (10 / 24)
    if (!(cardWidth > 0 && cardHeight > 0 && markerSize > 0)) return
    card.style.setProperty('--issue-scale-x', String(markerSize / cardWidth))
    card.style.setProperty('--issue-scale-y', String(markerSize / cardHeight))
    card.style.setProperty('--marker-radius', `${cardWidth * 0.18}px / ${cardHeight * 0.18}px`)
  }

  update()
  const observer = new ResizeObserver(update)
  observer.observe(card)
  observer.observe(trigger)
  return () => observer.disconnect()
}

const handleChecklistKey = (
  event: KeyboardEvent<HTMLInputElement>,
  submit: () => void,
  cancel?: () => void,
) => {
  if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
  if (event.key === 'Escape' && cancel) {
    event.preventDefault()
    cancel()
  } else if (event.key === 'Enter') {
    event.preventDefault()
    if (!event.repeat) submit()
  }
}

export default function ProjectWorkPage({
  account, initialIssues = [], initialDraft, projectName, exampleAnalysis,
}: {
  account?: { user: AuthUser; onLogout: () => void }
  initialIssues?: ReviewIssue[]
  initialDraft?: LocalVideo
  projectName?: string
  exampleAnalysis?: { time: number; message: string }
} = {}) {
  const location = useLocation()
  const navigate = useNavigate()
  const { projectId: pathProjectId } = useParams()
  const routeState = location.state as WorkRouteState | null
  const projectId = pathProjectId ?? routeState?.projectId
  const serverBacked = Boolean(pathProjectId || (routeState?.serverBacked && routeState.projectId))
  const initialVideo = initialDraft ?? routeState?.draftVideo
  const initialProject =
    routeState?.teamKey && routeState.projectId
      ? getLocalProject(routeState.teamKey, routeState.projectId)
      : undefined
  const user = account?.user ?? getCachedUser()
  const profileHref = useHref('/mypage')
  const settingsHref = useHref('/settings')
  const teamsHref = useHref('/teams')
  const inputRef = useRef<HTMLInputElement>(null)
  const revisionInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const playerRef = useRef<HTMLElement>(null)
  const issueEditInputRef = useRef<HTMLInputElement>(null)
  const positionButtonRef = useRef<HTMLButtonElement>(null)
  const nextId = useRef(0)
  const localVideoSelected = useRef(false)
  const tabId = useId()
  const [video, setVideo] = useState<LocalVideo | null>(initialVideo ?? null)
  const [videoFrame, setVideoFrame] = useState<{
    url: string
    width: number
    height: number
  } | null>(null)
  const frame = videoFrame?.url === video?.url ? videoFrame : null
  const [project, setProject] = useState(initialProject)
  const [serverProject, setServerProject] = useState<ApiProject | null>(null)
  const [teamAvatars, setTeamAvatars] = useState<{
    teamId: string
    urls: Map<string, string | undefined>
  } | null>(null)
  const [projectLoading, setProjectLoading] = useState(Boolean(pathProjectId))
  const [teamName, setTeamName] = useState(routeState?.teamName ?? '')
  const [projectNameOverride, setProjectNameOverride] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsSaving, setSettingsSaving] = useState(false)
  const [settingsError, setSettingsError] = useState('')
  const [deletionPermission, setDeletionPermission] = useState<{
    teamId: string
    role?: ApiTeamRole
    error?: string
  } | null>(null)
  const [settingsValue, setSettingsValue] = useState<ProjectSettingsValue>({
    name: initialProject?.name ?? initialVideo?.name.replace(/\.[^.]+$/, '') ?? '프로젝트 작업',
    description: initialProject?.description ?? '',
    status: initialProject?.status ?? 'inProgress',
    imageUrl: initialProject?.coverSrc,
  })
  const [settingsDraft, setSettingsDraft] = useState(settingsValue)
  const temporaryImageUrl = useRef<string | null>(null)
  const temporaryImageFile = useRef<File | null>(null)
  const [error, setError] = useState('')
  const [pageErrorKind, setPageErrorKind] = useState<PageErrorKind | null>(null)
  const [dragging, setDragging] = useState(false)
  const [isPlayerFullscreen, setIsPlayerFullscreen] = useState(false)
  const [duration, setDuration] = useState(0)
  const [activeTab, setActiveTab] = useState<'issues' | 'versions'>('issues')
  const [checks, setChecks] = useState<ApiChecklistItem[]>([])
  const [checklistDraft, setChecklistDraft] = useState('')
  const [checklistEdit, setChecklistEdit] = useState<{ id: string; label: string } | null>(null)
  const checklistEditInput = useRef<HTMLInputElement>(null)
  const checklistEditingId = checklistEdit?.id
  const [checklistVersionId, setChecklistVersionId] = useState<string | null>(null)
  const [versions, setVersions] = useState<ApiProjectVersion[]>([])
  const [versionsLoading, setVersionsLoading] = useState(serverBacked)
  const currentVersion = versions.find((item) => item.projectId === projectId && item.isCurrent)
  const [viewedVersionId, setViewedVersionId] = useState<string | null>(null)
  const viewedVersion =
    versions.find((item) => item.projectId === projectId && item.id === viewedVersionId) ??
    currentVersion
  const [versionSelection, setVersionSelection] = useState<{
    projectId: string
    pending?: boolean
    error?: string
  } | null>(null)
  const activeVersionSelection = versionSelection?.projectId === projectId ? versionSelection : null
  const versionRequest = useRef<AbortController | null>(null)
  useEffect(() => () => {
    versionRequest.current?.abort()
    versionRequest.current = null
  }, [projectId])
  const [versionDownloading, setVersionDownloading] = useState(false)
  const [versionDownloadError, setVersionDownloadError] = useState('')
  const versionDownload = useRef<AbortController | null>(null)
  useEffect(() => () => versionDownload.current?.abort(), [projectId])
  const canChangeVersion = serverBacked && canUploadProjectMedia(serverProject, projectId)
  const uploadBlocked = serverBacked && !canChangeVersion
  const [checklistSaving, setChecklistSaving] = useState(false)
  const [checklistError, setChecklistError] = useState('')
  const [revisionFile, setRevisionFile] = useState<File | null>(null)
  const [revisionError, setRevisionError] = useState('')
  const [revisionDragging, setRevisionDragging] = useState(false)
  const [reviewReady, setReviewReady] = useState(false)
  const [revisionSaving, setRevisionSaving] = useState(false)
  const revisionDisabled = !video || revisionSaving || uploadBlocked || activeVersionSelection?.pending
  const [revisionConfirmedBytes, setRevisionConfirmedBytes] = useState(0)
  const [revisionRegistering, setRevisionRegistering] = useState(false)
  const [revisionCancelling, setRevisionCancelling] = useState(false)
  const revisionUpload = useRef<AbortController | null>(null)
  useEffect(() => () => revisionUpload.current?.abort(), [projectId])
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null)
  const [thumbnailSaving, setThumbnailSaving] = useState(false)
  const [thumbnailError, setThumbnailError] = useState('')
  const [localIssues, setLocalIssues] = useState<ReviewIssue[]>(initialIssues)
  const [issueList, setIssueList] = useState<{
    scope: string
    issues: ReviewIssue[]
    error?: string
  } | null>(null)
  const [issueLoadAttempt, setIssueLoadAttempt] = useState(0)
  const savingReview = useRef(false)
  const issueWriteRevision = useRef(0)
  const [reviewSave, setReviewSave] = useState<{
    scope: string
    status: 'saving' | 'saved' | 'error'
    message?: string
  } | null>(null)
  const issueVersionId = video?.shared ? (viewedVersion?.id ?? null) : null
  const viewedVersionLabel = issueVersionId && viewedVersion
    ? `Version ${String(viewedVersion.versionNumber).padStart(2, '0')}`
    : null
  const checklistReady =
    !serverBacked || (Boolean(issueVersionId) && issueVersionId === checklistVersionId)
  const issueScope =
    serverBacked && projectId && issueVersionId
      ? `${projectId}/${issueVersionId}/${issueLoadAttempt}`
      : ''
  const activeIssueList = issueList?.scope === issueScope ? issueList : null
  const issues = useMemo(
    () => (serverBacked ? (activeIssueList?.issues ?? []) : localIssues),
    [activeIssueList, localIssues, serverBacked],
  )
  const issueListReady = !serverBacked || Boolean(activeIssueList && !activeIssueList.error)
  const reviewSaveState = reviewSave?.scope === issueScope ? reviewSave : null
  const reviewSaving = reviewSaveState?.status === 'saving'
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(initialIssues[0]?.id ?? null)
  const [issueFormOpen, setIssueFormOpen] = useState(false)
  const [issueDraftTime, setIssueDraftTime] = useState<number | null>(null)
  const [issueTitle, setIssueTitle] = useState('')
  const [issueError, setIssueError] = useState('')
  const [positionsVisible, setPositionsVisible] = useState(false)
  const [positionPicker, dispatchPositionPicker] = useReducer(positionPickerReducer, null)
  const pickingPosition = activeTab === 'issues' && issueFormOpen && positionPicker !== null
  const positionSelection = positionPicker?.selection ?? null
  const positionPickingDisabled = !frame || reviewSaving || revisionSaving
  const cancelPositionPicker = () => {
    dispatchPositionPicker({ type: 'cancel' })
    positionButtonRef.current?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (!pickingPosition || reviewSaving) return
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return
      event.preventDefault()
      dispatchPositionPicker({ type: 'cancel' })
      positionButtonRef.current?.focus({ preventScroll: true })
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [pickingPosition, reviewSaving])
  const [issueEditor, setIssueEditor] = useState<{
    id: string
    placement: 'card' | 'detail'
  } | null>(null)
  const editingIssueId = issueEditor?.id
  const [issueEditTitle, setIssueEditTitle] = useState('')
  const [issueEditTime, setIssueEditTime] = useState<number | null>(null)
  const [issueEditError, setIssueEditError] = useState('')
  const selectedIssue = issues.find((issue) => issue.id === selectedIssueId)
  useEffect(() => {
    if (activeTab !== 'issues' || !issueEditor || issueEditor.id !== selectedIssueId) return
    const input = issueEditInputRef.current
    input?.focus({ preventScroll: true })
    input?.scrollIntoView({
      block: issueEditor.placement === 'card' ? 'nearest' : 'center',
      inline: 'nearest',
    })
  }, [activeTab, issueEditor, selectedIssueId])

  const markerGroups = useMemo(() => {
    const groups = new Map<number, ReviewIssue[]>()
    for (const issue of issues) {
      if (issue.time === null) continue
      const second = Math.floor(issue.time)
      const group = groups.get(second)
      if (group) group.push(issue)
      else groups.set(second, [issue])
    }
    return groups
  }, [issues])
  const author = user?.nickname?.trim() || '나'
  const ownerId = user?.id || 'local'
  const listPath =
    routeState?.listPath ??
    (serverProject ? `/teams/${encodeURIComponent(serverProject.teamId)}/projects` : '/teams')
  const currentTeamName = teamName || routeState?.teamName || '팀 목록'
  const avatarTeamId = serverProject?.id === projectId ? serverProject?.teamId : undefined
  const avatarFor = (userId: string) =>
    (teamAvatars?.teamId === avatarTeamId ? teamAvatars?.urls.get(userId) : undefined) ||
    (userId === user?.id ? user.avatarUrl : undefined)

  useEffect(() => {
    if (!avatarTeamId) return
    let active = true
    getTeamMembers(avatarTeamId)
      .then(({ members }) => {
        if (active) {
          setTeamAvatars({
            teamId: avatarTeamId,
            urls: new Map(members.map((member) => [member.userId, member.avatarUrl])),
          })
        }
      })
      .catch(() => {
        // The review thread can show the default profile icon when team avatars are unavailable.
      })
    return () => {
      active = false
    }
  }, [avatarTeamId])

  useEffect(() => {
    const handleFullscreenChange = () =>
      setIsPlayerFullscreen(document.fullscreenElement === playerRef.current)

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  useEffect(
    () => () => {
      if (video && !video.shared) URL.revokeObjectURL(video.url)
    },
    [video],
  )

  useEffect(() => {
    if (!pathProjectId) return
    let active = true
    const loadProject = async () => {
      setProjectLoading(true)
      setError('')
      setPageErrorKind(null)
      try {
        const response = await getProject(pathProjectId)
        if (!active) return
        const loadedProject = response.project
        setServerProject(loadedProject)
        setVideo({
          name: loadedProject.videoFileName || loadedProject.name,
          url: resolveProjectMediaUrl(loadedProject.videoUrl),
          shared: true,
        })
        const value = {
          name: loadedProject.name,
          description: loadedProject.description ?? '',
          status: statusFromApi[loadedProject.status],
          imageUrl: loadedProject.thumbnailUrl
            ? resolveProjectMediaUrl(loadedProject.thumbnailUrl)
            : undefined,
        }
        setSettingsValue(value)
        setSettingsDraft(value)
        void getTeam(loadedProject.teamId).then(
          ({ team }) => {
            if (active) setTeamName(team.name)
          },
          () => {
            if (active) setTeamName(routeState?.teamName ?? '팀 프로젝트 목록')
          },
        )
      } catch (reason) {
        if (!active) return
        if (reason instanceof ApiError && reason.status === 401) {
          navigate('/session-expired', { replace: true })
          return
        }
        const kind = getApiErrorKind(reason)
        if (kind !== 'request' && kind !== 'sessionExpired') setPageErrorKind(kind)
        setError(getApiErrorMessage(reason, '프로젝트 정보를 불러오지 못했습니다.'))
      } finally {
        if (active) setProjectLoading(false)
      }
    }
    void loadProject()
    return () => {
      active = false
    }
  }, [navigate, pathProjectId, routeState?.teamName])

  useEffect(() => {
    if (!pathProjectId) return
    let active = true
    let fetching = false
    const refreshProject = async () => {
      if (fetching || document.visibilityState !== 'visible' || settingsOpen) return
      fetching = true
      try {
        const response = await getProject(pathProjectId)
        if (!active) return
        const latest = response.project
        setServerProject(latest)
        setProjectNameOverride((current) =>
          current === null || current === serverProject?.name ? latest.name : current,
        )
        setSettingsValue({
          name: latest.name,
          description: latest.description ?? '',
          status: statusFromApi[latest.status],
          imageUrl: latest.thumbnailUrl ? resolveProjectMediaUrl(latest.thumbnailUrl) : undefined,
        })
      } catch (reason) {
        if (!active) return
        if (reason instanceof ApiError && reason.status === 401) {
          navigate('/session-expired', { replace: true })
          return
        }
        console.error('[API] 프로젝트 정보를 자동 새로고침하지 못했습니다.', reason)
      } finally {
        fetching = false
      }
    }
    const intervalId = window.setInterval(() => void refreshProject(), 5000)
    window.addEventListener('focus', refreshProject)
    document.addEventListener('visibilitychange', refreshProject)
    return () => {
      active = false
      window.clearInterval(intervalId)
      window.removeEventListener('focus', refreshProject)
      document.removeEventListener('visibilitychange', refreshProject)
    }
  }, [navigate, pathProjectId, settingsOpen, serverProject?.name])

  useEffect(
    () => () => {
      if (thumbnailUrl) URL.revokeObjectURL(thumbnailUrl)
    },
    [thumbnailUrl],
  )

  useEffect(
    () => () => {
      if (temporaryImageUrl.current) URL.revokeObjectURL(temporaryImageUrl.current)
    },
    [],
  )

  useEffect(() => {
    if (!serverBacked || !projectId) return
    let active = true
    getProjectVersions(projectId)
      .then(({ versions }) => {
        if (!active) return
        setVersions(versions)
        setViewedVersionId(null)
        setVersionSelection(null)
        if (localVideoSelected.current) return
        const current = versions.find((version) => version.isCurrent)
        if (!current) {
          setChecklistError('현재 영상 버전을 찾을 수 없습니다.')
          return
        }
        const videoUrl = resolveProjectMediaUrl(current.videoUrl)
        setVideo({ name: current.fileName, url: videoUrl, shared: true })
        if (routeState?.teamKey) {
          const saved = updateLocalProject(routeState.teamKey, projectId, {
            videoName: current.fileName,
            videoUrl,
          })
          if (saved) setProject(saved)
        }
      })
      .catch((reason: unknown) => {
        if (active)
          setChecklistError(getApiErrorMessage(reason, '체크리스트를 불러오지 못했습니다.'))
      })
      .finally(() => {
        if (active) setVersionsLoading(false)
      })
    return () => {
      active = false
    }
  }, [projectId, serverBacked, routeState?.teamKey])

  useEffect(() => {
    if (!serverBacked || !projectId || !issueVersionId) return
    let active = true
    getVersionChecklist(projectId, issueVersionId)
      .then(({ items }) => {
        if (!active) return
        setChecks(items)
        setChecklistVersionId(issueVersionId)
        setChecklistError('')
      })
      .catch((reason: unknown) => {
        if (active)
          setChecklistError(getApiErrorMessage(reason, '체크리스트를 불러오지 못했습니다.'))
      })
    return () => {
      active = false
    }
  }, [serverBacked, projectId, issueVersionId])

  useEffect(() => {
    if (!issueScope || !projectId || !issueVersionId) return
    const controller = new AbortController()
    let fetching = false
    const refreshIssues = async () => {
      if (fetching || savingReview.current || document.visibilityState !== 'visible') return
      fetching = true
      const revision = issueWriteRevision.current
      // A response started before a local write can contain an older list.
      const isCurrent = () =>
        !controller.signal.aborted && revision === issueWriteRevision.current
      try {
        const { issues } = await getVersionIssues(projectId, issueVersionId, controller.signal)
        if (isCurrent()) {
          setIssueList({ scope: issueScope, issues: issues.map(toReviewIssue).sort(byIssueTime) })
        }
      } catch (reason) {
        if (!isCurrent()) return
        if (reason instanceof ApiError && reason.status === 401) {
          navigate('/session-expired', { replace: true })
          return
        }
        const accessLost = reason instanceof ApiError && [403, 404].includes(reason.status)
        setIssueList((previous) =>
          !accessLost && previous?.scope === issueScope && !previous.error
            ? previous
            : {
                scope: issueScope,
                issues: [],
                error: getApiErrorMessage(reason, '이슈 목록을 불러오지 못했습니다.'),
              },
        )
      } finally {
        fetching = false
      }
    }
    void refreshIssues()
    const intervalId = window.setInterval(refreshIssues, 5000)
    window.addEventListener('focus', refreshIssues)
    document.addEventListener('visibilitychange', refreshIssues)
    return () => {
      controller.abort()
      window.clearInterval(intervalId)
      window.removeEventListener('focus', refreshIssues)
      document.removeEventListener('visibilitychange', refreshIssues)
    }
  }, [issueScope, projectId, issueVersionId, navigate])

  const saveChecklist = async (
    next: ApiChecklistItem[],
    draftChange?: { apply: () => void; rollback: () => void },
  ) => {
    if (checklistSaving || revisionSaving || versionRequest.current || !checklistReady) return false
    if (serverBacked && (!projectId || !checklistVersionId)) return false
    setChecklistError('')
    const previous = checks
    setChecks(next)
    draftChange?.apply()
    if (!serverBacked || !projectId || !checklistVersionId) return true

    setChecklistSaving(true)
    try {
      const { items } = await saveVersionChecklist(projectId, checklistVersionId, next)
      setChecks((current) => (current === next ? items : current))
      return true
    } catch (reason) {
      setChecks((current) => (current === next ? previous : current))
      draftChange?.rollback()
      setChecklistError(getApiErrorMessage(reason, '체크리스트를 저장하지 못했습니다.'))
      return false
    } finally {
      setChecklistSaving(false)
    }
  }

  const addChecklistItem = async () => {
    const label = checklistDraft.trim()
    if (!label || checklistSaving || revisionSaving || !checklistReady) return
    if (checks.length >= 100) {
      setChecklistError('체크리스트는 최대 100개까지 추가할 수 있습니다.')
      return
    }
    await saveChecklist([...checks, { id: crypto.randomUUID(), label, checked: false }], {
      apply: () => setChecklistDraft(''),
      rollback: () => setChecklistDraft((current) => current || checklistDraft),
    })
  }

  const toggleCheck = (id: string) =>
    saveChecklist(
      checks.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)),
    )

  const updateChecklistItem = async () => {
    const label = checklistEdit?.label.trim()
    if (!checklistEdit || !label) return
    const updated = checks.map((item) => (item.id === checklistEdit.id ? { ...item, label } : item))
    await saveChecklist(updated, {
      apply: () => setChecklistEdit(null),
      rollback: () => setChecklistEdit(checklistEdit),
    })
  }

  const deleteChecklistItem = async (id: string) => {
    const saved = await saveChecklist(checks.filter((item) => item.id !== id))
    if (saved && checklistEditingId === id) setChecklistEdit(null)
  }

  useEffect(() => {
    if (activeTab === 'issues' && checklistEditingId) checklistEditInput.current?.focus()
  }, [activeTab, checklistEditingId])

  const deletionTeamId = serverBacked && serverProject?.id === projectId
    ? serverProject?.teamId
    : undefined

  useEffect(() => {
    if (!settingsOpen || !deletionTeamId) return
    let active = true
    getTeam(deletionTeamId).then(
      ({ team }) => {
        if (active) setDeletionPermission({ teamId: deletionTeamId, role: team.role })
      },
      (reason: unknown) => {
        if (!active) return
        setDeletionPermission({
          teamId: deletionTeamId,
          error: getApiErrorMessage(reason, '삭제 권한을 확인하지 못했습니다. 설정을 다시 열어 주세요.'),
        })
      },
    )
    return () => {
      active = false
    }
  }, [settingsOpen, deletionTeamId])

  const permission = deletionPermission?.teamId === deletionTeamId ? deletionPermission : null
  let deletion: ProjectDeletionAction | undefined
  if (projectId && deletionTeamId && serverProject) {
    if (permission?.role === 'LEADER' || permission?.role === 'DEPUTY') {
      deletion = {
        kind: 'delete',
        projectName: serverProject.name,
        submit: async () => {
          await deleteProject(projectId)
          removeLocalProject(
            routeState?.teamKey ?? `${user?.id ?? 'guest'}:${deletionTeamId}`,
            projectId,
          )
          forgetDeletedProjectCreation(deletionTeamId, projectId)
          navigate(`/teams/${encodeURIComponent(deletionTeamId)}/projects`, {
            replace: true,
            state: { teamName: currentTeamName, deletedProjectId: projectId },
          })
        },
      }
    } else if (permission?.role === 'MEMBER') {
      deletion = {
        kind: 'request',
        projectName: serverProject.name,
        submit: (message) => requestProjectDeletion(projectId, message),
      }
    }
  }
  const deletionUnavailableReason = deletion
    ? undefined
    : deletionTeamId
      ? permission?.error ?? (permission ? '삭제 권한을 확인하지 못했습니다.' : '삭제 권한 확인 중…')
      : '서버 프로젝트에서 사용할 수 있습니다.'

  const closeSettings = () => {
    if (settingsSaving) return
    if (temporaryImageUrl.current) URL.revokeObjectURL(temporaryImageUrl.current)
    temporaryImageUrl.current = null
    temporaryImageFile.current = null
    setSettingsError('')
    setSettingsOpen(false)
  }

  const uploadThumbnail = async (id: string, file: File) => {
    if (uploadBlocked) throw new Error(projectUploadHint)
    const signal = getSessionSignal()
    await checkProjectUploadPermission(id, signal)
    return uploadProjectImage(file, signal)
  }

  const saveSettings = async (next: ProjectSettingsValue) => {
    if (settingsSaving) return
    setSettingsError('')
    setSettingsSaving(true)
    try {
      let savedValue = { ...next, name: next.name.trim() }
      if (serverBacked && projectId) {
        const uploadedImage = temporaryImageFile.current
          ? await uploadThumbnail(projectId, temporaryImageFile.current)
          : undefined
        const { project: updated } = await updateProject(projectId, {
          name: savedValue.name,
          description: savedValue.description,
          status: statusToApi[savedValue.status],
          ...(uploadedImage ? { thumbnailUrl: resolveProjectMediaUrl(uploadedImage.url) } : {}),
        })
        savedValue = {
          name: updated.name,
          description: updated.description,
          status: statusFromApi[updated.status],
          imageUrl: updated.thumbnailUrl
            ? resolveProjectMediaUrl(updated.thumbnailUrl)
            : uploadedImage
              ? resolveProjectMediaUrl(uploadedImage.url)
              : settingsValue.imageUrl,
        }
        setServerProject(updated)
      }
      const saved =
        routeState?.teamKey && routeState.projectId
          ? updateLocalProject(routeState.teamKey, routeState.projectId, {
              name: savedValue.name,
              description: savedValue.description,
              status: savedValue.status,
              coverSrc: savedValue.imageUrl,
            })
          : undefined
      if (saved) setProject(saved)
      setSettingsValue(savedValue)
      setProjectNameOverride(savedValue.name)
      if (temporaryImageUrl.current) URL.revokeObjectURL(temporaryImageUrl.current)
      temporaryImageUrl.current = null
      temporaryImageFile.current = null
      setSettingsOpen(false)
    } catch (reason) {
      setSettingsError(getApiErrorMessage(reason, '프로젝트 설정을 저장하지 못했습니다.'))
    } finally {
      setSettingsSaving(false)
    }
  }

  const saveThumbnail = async (file: File) => {
    if (thumbnailSaving) return
    setThumbnailError('')
    setThumbnailSaving(true)
    try {
      if (serverBacked && projectId) {
        const uploaded = await uploadThumbnail(projectId, file)
        const { project: updated } = await updateProject(projectId, {
          name: settingsValue.name,
          description: settingsValue.description,
          thumbnailUrl: resolveProjectMediaUrl(uploaded.url),
        })
        const imageUrl = updated.thumbnailUrl
          ? resolveProjectMediaUrl(updated.thumbnailUrl)
          : undefined
        const saved =
          routeState?.teamKey &&
          updateLocalProject(routeState.teamKey, projectId, {
            name: updated.name,
            description: updated.description,
            coverSrc: imageUrl,
          })
        if (saved) setProject(saved)
        setServerProject(updated)
        setSettingsValue((previous) => ({ ...previous, imageUrl }))
        setThumbnailUrl(null)
      } else {
        setThumbnailUrl(URL.createObjectURL(file))
      }
    } catch (reason) {
      setThumbnailError(getApiErrorMessage(reason, '썸네일을 저장하지 못했습니다.'))
    } finally {
      setThumbnailSaving(false)
    }
  }

  const selectFile = (file?: File) => {
    if (savingReview.current || checklistSaving || revisionSaving || versionRequest.current) return
    if (!file) return
    if (!file.type.startsWith('video/')) {
      setError('영상 파일을 선택해 주세요.')
      return
    }
    if (
      video &&
      (issues.length > 0 ||
        revisionFile ||
        checks.length > 0 ||
        checklistDraft.trim() ||
        issueFormOpen ||
        issueTitle.trim()) &&
      !window.confirm(
        '영상을 변경하면 이슈, 코멘트, 수정본과 체크리스트가 초기화됩니다. 계속할까요?',
      )
    ) {
      return
    }
    setError('')
    localVideoSelected.current = true
    setViewedVersionId(null)
    setChecklistVersionId(null)
    setChecklistError('')
    setDuration(0)
    setRevisionFile(null)
    setReviewReady(false)
    setRevisionError('')
    setLocalIssues([])
    setSelectedIssueId(null)
    setIssueFormOpen(false)
    setIssueDraftTime(null)
    dispatchPositionPicker({ type: 'cancel' })
    setIssueTitle('')
    setIssueError('')
    setIssueEditor(null)
    setIssueEditError('')
    setChecks([])
    setChecklistDraft('')
    setChecklistEdit(null)
    setVideo({ name: file.name, url: URL.createObjectURL(file) })
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    selectFile(event.target.files?.[0])
    event.target.value = ''
  }

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    setDragging(false)
    selectFile(event.dataTransfer.files[0])
  }

  const selectRevision = (file?: File) => {
    if (!file || uploadBlocked || revisionSaving) return
    if (!video) {
      setRevisionError('기존 영상을 먼저 선택해 주세요.')
      return
    }
    if (file.type !== 'video/mp4' && !(file.type === '' && /\.mp4$/i.test(file.name))) {
      setRevisionError('MP4 영상 파일을 선택해 주세요.')
      return
    }
    setRevisionFile(file)
    setRevisionError('')
    setReviewReady(false)
  }

  const showServerVersion = (version: ApiProjectVersion) => {
    const videoUrl = resolveProjectMediaUrl(version.videoUrl)
    videoRef.current?.pause()
    if (video?.url !== videoUrl || issueVersionId !== version.id) {
      setDuration(0)
      setVideoFrame(null)
    }
    setViewedVersionId(version.id)
    setVideo({ name: version.fileName, url: videoUrl, shared: true })
    localVideoSelected.current = false
    setError('')
    if (issueVersionId === version.id) return

    setIssueList(null)
    setSelectedIssueId(null)
    setIssueFormOpen(false)
    setIssueDraftTime(null)
    dispatchPositionPicker({ type: 'cancel' })
    setIssueTitle('')
    setIssueError('')
    setIssueEditor(null)
    setIssueEditError('')
    setReviewSave(null)
    setChecks([])
    setChecklistDraft('')
    setChecklistEdit(null)
    setChecklistError('')
    setChecklistVersionId(null)
  }

  const viewServerVersion = async (version: ApiProjectVersion) => {
    if (versionRequest.current || savingReview.current || checklistSaving || revisionSaving) return
    const openIssues = () => {
      setActiveTab('issues')
      document.getElementById(`${tabId}-issues`)?.focus()
    }
    if (issueVersionId === version.id && !error) {
      setVersionSelection(null)
      openIssues()
      return
    }

    const controller = new AbortController()
    versionRequest.current = controller
    setVersionSelection({ projectId: version.projectId, pending: true })
    try {
      const { version: selected } = await getProjectVersion(
        version.projectId,
        version.id,
        AbortSignal.any([controller.signal, getSessionSignal()]),
      )
      if (controller.signal.aborted) return
      showServerVersion(selected)
      setVersionSelection(null)
      openIssues()
    } catch (reason) {
      if (controller.signal.aborted) return
      if (reason instanceof ApiError && reason.status === 401) {
        navigate('/session-expired', { replace: true })
        return
      }
      setVersionSelection({
        projectId: version.projectId,
        error: getApiErrorMessage(reason, '선택한 영상 버전을 불러오지 못했습니다.'),
      })
    } finally {
      if (versionRequest.current === controller) versionRequest.current = null
    }
  }

  const activateServerVersion = (version: ApiProjectVersion) => {
    const activeVersion = { ...version, isCurrent: true }
    setVersions((previous) => [
      activeVersion,
      ...previous.filter((item) => item.id !== version.id).map((item) => ({ ...item, isCurrent: false })),
    ])
    setServerProject((previous) =>
      previous?.id === version.projectId
        ? { ...previous, videoUrl: version.videoUrl, videoFileName: version.fileName }
        : previous,
    )
    showServerVersion(activeVersion)
    if (routeState?.teamKey) {
      const saved = updateLocalProject(routeState.teamKey, version.projectId, {
        videoName: version.fileName,
        videoUrl: resolveProjectMediaUrl(version.videoUrl),
      })
      if (saved) setProject(saved)
    }
  }

  const downloadLatestVersion = async () => {
    if (!serverBacked || !projectId || versionsLoading || versionDownload.current) return

    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, getSessionSignal()])
    versionDownload.current = controller
    setVersionDownloading(true)
    setVersionDownloadError('')
    try {
      const { versions } = await getProjectVersions(projectId, signal)
      const [latestVersion] = versions
      if (!latestVersion) {
        setVersionDownloadError('다운로드할 영상 버전이 없습니다.')
        return
      }

      const { blob, fileName } = await downloadProjectVersion(latestVersion, signal)
      signal.throwIfAborted()
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = fileName
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch (reason) {
      if (!signal.aborted) {
        setVersionDownloadError(getApiErrorMessage(reason, '영상 다운로드에 실패했습니다.'))
      }
    } finally {
      versionDownload.current = null
      setVersionDownloading(false)
    }
  }

  const registerRevision = async () => {
    if (
      !canChangeVersion ||
      !revisionFile ||
      revisionUpload.current ||
      versionRequest.current ||
      checklistSaving ||
      savingReview.current ||
      !serverBacked ||
      !projectId
    )
      return
    if (
      issues.length &&
      !window.confirm('새 버전을 등록할까요? 기존 이슈와 코멘트는 이전 영상 버전에 남습니다.')
    )
      return
    const controller = new AbortController()
    revisionUpload.current = controller
    setRevisionError('')
    setRevisionConfirmedBytes(0)
    setRevisionSaving(true)
    try {
      const signal = AbortSignal.any([controller.signal, getSessionSignal()])
      await checkProjectUploadPermission(projectId, signal)
      const uploaded = await uploadProjectVideo(revisionFile, {
        projectId,
        signal,
        onProgress: setRevisionConfirmedBytes,
      })
      signal.throwIfAborted()
      setRevisionRegistering(true)
      const { version } = await createProjectVersion(projectId, {
        videoUrl: uploaded.url,
        fileName: uploaded.fileName,
      })
      activateServerVersion(version)
      setRevisionFile(null)
      setReviewReady(false)
    } catch (reason) {
      if (!controller.signal.aborted) {
        setRevisionError(getApiErrorMessage(reason, '새 영상 버전을 등록하지 못했습니다.'))
      }
    } finally {
      revisionUpload.current = null
      setRevisionSaving(false)
      setRevisionRegistering(false)
      setRevisionCancelling(false)
    }
  }

  const togglePlayback = async () => {
    const player = videoRef.current
    if (!player) return
    if (player.paused) {
      try {
        await player.play()
      } catch {
        setError('영상을 재생할 수 없습니다. 다른 영상 파일을 선택해 주세요.')
      }
    } else {
      player.pause()
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
    } catch (logoutError) {
      setError('로그아웃에 실패했습니다. 계정 메뉴에서 다시 시도해 주세요.')
      throw logoutError
    }
    navigate('/login', { replace: true })
  }

  const seekTo = (time: number) => {
    if (!videoRef.current) return
    videoRef.current.currentTime = time
  }

  const setIssues = (update: (previous: ReviewIssue[]) => ReviewIssue[]) => {
    if (serverBacked) {
      setIssueList((previous) =>
        previous?.scope === issueScope
          ? { ...previous, issues: update(previous.issues) }
          : previous,
      )
    } else {
      setLocalIssues(update)
    }
  }

  const changeIssue = (id: string, update: (issue: ReviewIssue) => ReviewIssue) => {
    setIssues((previous) =>
      previous.map((issue) => (issue.id === id ? update(issue) : issue)).sort(byIssueTime),
    )
  }

  const saveReviewChange = async (operation: () => Promise<void>, errorMessage: string) => {
    if (savingReview.current || revisionSaving || versionRequest.current || !issueListReady) return
    savingReview.current = true
    if (serverBacked) {
      issueWriteRevision.current += 1
      setReviewSave({ scope: issueScope, status: 'saving' })
    }
    try {
      await operation()
      if (serverBacked) setReviewSave({ scope: issueScope, status: 'saved' })
    } catch (reason) {
      setReviewSave({
        scope: issueScope,
        status: 'error',
        message: getApiErrorMessage(reason, errorMessage),
      })
    } finally {
      savingReview.current = false
    }
  }

  const selectIssue = (issue: ReviewIssue) => {
    if (savingReview.current) return
    setSelectedIssueId(issue.id)
    setIssueEditor(null)
    if (issue.time === null) return
    if (isCommentPosition(issue.position)) {
      videoRef.current?.pause()
      setPositionsVisible(true)
      setActiveTab('issues')
    }
    seekTo(issue.time)
  }

  const addIssue = () => {
    const title = issueTitle.trim()
    if (!title) {
      setIssueError('이슈 제목을 입력해 주세요.')
      return
    }
    if (!video || issueDraftTime === null || !Number.isFinite(duration) || duration <= 0) return
    if (positionPicker && !positionSelection) return
    const time = Math.min(positionSelection?.time ?? issueDraftTime, duration)
    void saveReviewChange(async () => {
      let issue: ReviewIssue
      if (serverBacked) {
        if (!projectId || !issueVersionId) return
        const response = await createVersionIssue(projectId, issueVersionId, {
          title,
          startMs: Math.round(time * 1000),
          position: positionSelection?.position,
        })
        issue = { ...toReviewIssue(response.issue), comments: [] }
      } else {
        issue = {
          id: `local-${++nextId.current}`,
          time,
          title,
          author,
          ownerId,
          commentCount: 0,
          comments: [],
          ...(positionSelection ? { position: positionSelection.position } : {}),
        }
      }
      setIssues((previous) => [...previous, issue].sort(byIssueTime))
      setSelectedIssueId(issue.id)
      setIssueTitle('')
      setIssueError('')
      setIssueFormOpen(false)
      setIssueDraftTime(null)
      dispatchPositionPicker({ type: 'cancel' })
      setIssueEditor(null)
      if (issue.position && issue.time !== null) {
        videoRef.current?.pause()
        seekTo(issue.time)
        setPositionsVisible(true)
      }
    }, '이슈를 등록하지 못했습니다.')
  }

  const beginIssueEdit = (issue: ReviewIssue, placement: 'card' | 'detail') => {
    if (savingReview.current || issue.ownerId !== ownerId) return
    if (selectedIssueId !== issue.id) selectIssue(issue)
    setIssueEditTitle(issue.title)
    setIssueEditTime(issue.time)
    setIssueEditError('')
    setIssueEditor({ id: issue.id, placement })
  }

  const saveIssueEdit = () => {
    if (!selectedIssue || selectedIssue.id !== editingIssueId || selectedIssue.ownerId !== ownerId)
      return
    const title = issueEditTitle.trim()
    if (!title) {
      setIssueEditError('이슈 제목을 입력해 주세요.')
      return
    }
    const time =
      issueEditTime !== selectedIssue.time && issueEditTime !== null && duration > 0
        ? Math.min(Math.max(issueEditTime, 0), duration)
        : selectedIssue.time
    void saveReviewChange(async () => {
      if (serverBacked && projectId) {
        const startMs =
          time === null || time === selectedIssue.time ? undefined : Math.round(time * 1000)
        const endMs =
          startMs !== undefined && selectedIssue.endMs != null
            ? Math.max(startMs, selectedIssue.endMs)
            : undefined
        const { issue } = await updateProjectIssue(projectId, selectedIssue.id, {
          title,
          startMs,
          endMs,
        })
        changeIssue(selectedIssue.id, (previous) => ({ ...previous, ...toReviewIssue(issue) }))
      } else {
        changeIssue(selectedIssue.id, (issue) => ({ ...issue, title, time }))
      }
      setIssueEditor(null)
      setIssueEditError('')
    }, '이슈를 수정하지 못했습니다.')
  }

  const deleteIssue = (issue: ReviewIssue) => {
    if (savingReview.current || revisionSaving || issue.ownerId !== ownerId) return
    if (!window.confirm('이슈와 여기에 달린 코멘트를 삭제할까요?')) return
    void saveReviewChange(async () => {
      if (serverBacked && projectId) await deleteProjectIssue(projectId, issue.id)
      setIssues((previous) => previous.filter((item) => item.id !== issue.id))
      if (selectedIssueId === issue.id) {
        setSelectedIssueId(null)
      }
      if (editingIssueId === issue.id) setIssueEditor(null)
    }, '이슈를 삭제하지 못했습니다.')
  }

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await playerRef.current?.requestFullscreen()
    } catch {
      setError('전체 화면을 열 수 없습니다. 브라우저 설정을 확인해 주세요.')
    }
  }

  if (pageErrorKind && !projectLoading) {
    return <ErrorPage kind={pageErrorKind} onRetry={() => window.location.reload()} />
  }

  const navigationHeader = user ? (
    <NavigationHeader
      auth="signedIn"
      userName={user.nickname}
      email={user.email}
      avatarUrl={user.avatarUrl}
      onLogout={account?.onLogout ?? handleLogout}
      homeHref={account ? teamsHref : listPath}
      onHomeClick={() => navigate(listPath)}
      profileHref={profileHref}
      settingsHref={settingsHref}
      links={account ? [{ label: '내 팀', href: teamsHref }] : SIGNED_IN_NAVIGATION_LINKS}
    />
  ) : (
    <NavigationHeader
      auth="guest"
      loginHref="/login"
      homeHref={listPath}
      onHomeClick={() => navigate(listPath)}
      links={[{ label: '내 팀', href: '/teams' }]}
    />
  )
  const breadcrumbs = (
    <nav aria-label="현재 위치" className="mb-[8px] text-[12px] text-[var(--theme-muted,#6b7280)]">
      <Link to={listPath} className="hover:underline">
        {currentTeamName}
      </Link>{' '}
      / 프로젝트 작업
    </nav>
  )

  if (projectLoading) {
    return (
      <div className={workPageClassName}>
        {navigationHeader}
        <main className={workMainClassName}>
          {breadcrumbs}
          <ProjectWorkSkeleton gridClassName={workGridClassName} />
        </main>
      </div>
    )
  }

  return (
    <div className={workPageClassName}>
      {navigationHeader}
      <main className={workMainClassName}>
        {breadcrumbs}
        <div className="mb-[16px] flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[28px] font-semibold lg:text-[32px]">
                {projectNameOverride ??
                  projectName ??
                  serverProject?.name ??
                  project?.name ??
                  video?.name.replace(/\.[^.]+$/, '') ??
                  '프로젝트 작업'}
              </h1>
              {video && !serverProject && (
                <span className="rounded-[6px] bg-[var(--theme-selected,#eff5ff)] px-3 py-1 text-[12px] font-medium text-[var(--theme-link,#2563eb)]">
                  {serverBacked ? '프로젝트 작업' : '로컬 작업'}
                </span>
              )}
            </div>
            <p className="mt-1 text-[13px] text-[var(--theme-muted,#6b7280)]">영상 검토 작업</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={settingsSaving || (!project && !serverProject)}
              onClick={() => {
                setSettingsError('')
                setSettingsDraft(settingsValue)
                setDeletionPermission(null)
                setSettingsOpen(true)
              }}
              className={`rounded-[7px] border border-[var(--theme-border,#e3e6eb)] px-5 py-2.5 text-[14px] font-semibold hover:bg-[var(--theme-canvas,#f8fafc)] ${commonStyles.focus}`}
            >
              프로젝트 설정
            </button>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={`rounded-[7px] border border-[var(--theme-border,#e3e6eb)] px-5 py-2.5 text-[14px] font-semibold hover:bg-[var(--theme-canvas,#f8fafc)] ${commonStyles.focus}`}
            >
              {video ? '영상 변경' : '영상 선택'}
            </button>
            <button
              type="button"
              disabled={revisionDisabled}
              title={uploadBlocked ? projectUploadHint : undefined}
              onClick={() => {
                setActiveTab('versions')
                revisionInputRef.current?.click()
              }}
              className={`rounded-[7px] theme-primary bg-[#2563eb] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
            >
              수정본 선택
            </button>
          </div>
        </div>

        {settingsOpen && (
          <ProjectSettingsDialog
            open
            imageChangeDisabled={uploadBlocked}
            value={settingsDraft}
            onChange={setSettingsDraft}
            onClose={closeSettings}
            onSave={saveSettings}
            saving={settingsSaving}
            saveError={settingsError}
            onImageChange={(file) => {
              const validImage =
                file.type === 'image/jpeg' ||
                file.type === 'image/png' ||
                /\.(jpe?g|png)$/i.test(file.name)
              if (!validImage) {
                setSettingsError('JPEG 또는 PNG 이미지를 선택해 주세요.')
                return
              }
              if (temporaryImageUrl.current) URL.revokeObjectURL(temporaryImageUrl.current)
              const url = URL.createObjectURL(file)
              temporaryImageUrl.current = url
              temporaryImageFile.current = file
              setSettingsDraft((previous) => ({ ...previous, imageUrl: url }))
            }}
            teamName={currentTeamName === '팀 목록' ? '소속 팀 없음' : currentTeamName}
            avatarLabel="P"
            approvalRequests={[]}
            immediateVersions={serverBacked}
            deletion={deletion}
            deletionUnavailableReason={deletionUnavailableReason}
          />
        )}

        <input
          ref={inputRef}
          type="file"
          accept="video/*"
          className="sr-only"
          aria-label="영상 파일 선택"
          onChange={handleFileChange}
        />
        <input
          ref={revisionInputRef}
          type="file"
          accept="video/mp4"
          disabled={revisionDisabled}
          className="sr-only"
          aria-label="수정 영상 파일 선택"
          onChange={(event) => {
            selectRevision(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        <div className={workGridClassName}>
          <div className="min-w-0">
            <section
              ref={playerRef}
              aria-label="영상 플레이어"
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false)
              }}
              onDrop={handleDrop}
              className={`${playerStyles.player} overflow-hidden rounded-[10px] bg-[#131923] text-white ${dragging ? 'ring-4 ring-[var(--theme-focus,#2563eb)]' : ''}`}
            >
              {video ? (
                <ReviewVideo
                  key={`${issueVersionId ?? ''}/${video.url}`}
                  url={video.url}
                  videoRef={videoRef}
                  frame={frame}
                  duration={duration}
                  issues={issues}
                  selectedIssueId={selectedIssueId}
                  avatarFor={avatarFor}
                  pickingPosition={pickingPosition}
                  positionsVisible={positionsVisible}
                  positionSelection={positionSelection}
                  isPlayerFullscreen={isPlayerFullscreen}
                  onMetadata={({ duration, videoWidth, videoHeight }) => {
                    setDuration(duration)
                    if (videoWidth > 0 && videoHeight > 0) {
                      setVideoFrame({ url: video.url, width: videoWidth, height: videoHeight })
                    }
                  }}
                  onError={() => {
                    setVideoFrame(null)
                    dispatchPositionPicker({ type: 'cancel' })
                    setError(
                      '이 영상은 브라우저에서 재생할 수 없습니다. 다른 파일을 선택해 주세요.',
                    )
                  }}
                  onPick={(time, position) => {
                    if (savingReview.current) return
                    dispatchPositionPicker({ type: 'select', selection: { time, position } })
                  }}
                  onSelect={(id) => {
                    const issue = issues.find((item) => item.id === id)
                    if (issue) selectIssue(issue)
                  }}
                  onPlayback={() => void togglePlayback()}
                  onFullscreen={() => void toggleFullscreen()}
                  onTogglePositions={() => setPositionsVisible((visible) => !visible)}
                  markers={Array.from(markerGroups.values()).map((group) => {
                    const markerTime = group[0]?.time
                    if (markerTime == null || !Number.isFinite(duration) || duration <= 0)
                      return null
                    const selectedIndex = group.findIndex((issue) => issue.id === selectedIssueId)
                    const nextIssue = group[(selectedIndex + 1) % group.length]
                    const hasPosition = group.some((issue) => isCommentPosition(issue.position))
                    const timecode = formatTime(markerTime)
                    const markerPercent = Math.min(
                      100,
                      Math.max(0, (markerTime / duration) * 100),
                    )
                    const cardAlignment =
                      markerPercent < 45
                        ? 'left-[calc(50%-5px)] origin-bottom-left'
                        : markerPercent > 55
                          ? 'right-[calc(50%-5px)] origin-bottom-right'
                          : 'left-1/2 -translate-x-1/2 origin-bottom'
                    return (
                      <button
                        key={Math.floor(markerTime)}
                        type="button"
                        onClick={() => selectIssue(nextIssue)}
                        aria-label={
                          (group.length === 1
                            ? `${timecode} ${group[0].title} 이슈로 이동`
                            : `${timecode} 이슈 ${group.length}개, 누를 때마다 다음 이슈로 이동`) +
                          (hasPosition ? ', 좌표 코멘트 포함' : '')
                        }
                        style={{
                          left: `calc(${markerPercent}% + ${6 - markerPercent * 0.12}px)`,
                        }}
                        className={`group absolute bottom-[7px] z-10 size-6 -translate-x-1/2 rounded-[4px] hover:z-20 focus-visible:z-20 ${commonStyles.focus}`}
                      >
                        {hasPosition && (
                          <span
                            title="좌표 코멘트"
                            className="absolute -top-1.5 left-1/2 -translate-x-1/2 text-[var(--theme-focus,#2563eb)] group-hover:opacity-0 group-focus-visible:opacity-0"
                          >
                            <PositionIcon className="size-3.5" />
                          </span>
                        )}
                        <span
                          ref={measureIssueMarker}
                          aria-hidden="true"
                          className={`absolute bottom-[4px] max-h-[340px] w-[210px] max-w-[min(210px,calc(100vw-100px))] [scale:var(--issue-scale-x,0.05)_var(--issue-scale-y,0.1)] overflow-hidden rounded-[var(--marker-radius,8px)] border border-[var(--theme-border,#d1d5db)] bg-[var(--theme-focus,#fff)] text-left text-[12px] leading-[1.5] transition-[scale,border-radius,box-shadow] duration-[250ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] group-hover:[scale:1] group-hover:rounded-[8px] group-hover:bg-[var(--theme-surface,#fff)] group-hover:shadow-md group-focus-visible:[scale:1] group-focus-visible:rounded-[8px] group-focus-visible:bg-[var(--theme-surface,#fff)] group-focus-visible:shadow-md motion-reduce:transition-none ${cardAlignment}`}
                        >
                          <span className="block px-3 py-2 text-[var(--theme-text,#16181d)] opacity-0 transition-opacity duration-100 group-hover:opacity-100 group-hover:delay-100 group-focus-visible:opacity-100 group-focus-visible:delay-100 motion-reduce:transition-none">
                            <span className="block font-semibold">
                              {timecode} 이슈{group.length > 1 ? ` ${group.length}개` : ''}
                            </span>
                            {group.slice(0, 3).map((issue, index) => (
                              <span key={issue.id} className="mt-1.5 block break-words">
                                {group.length > 1 && (
                                  <span className="mr-1 font-semibold">{index + 1}.</span>
                                )}
                                {issue.title}
                                {isCommentPosition(issue.position) && (
                                  <PositionIcon className="ml-1 inline size-3.5 text-[var(--theme-link,#2563eb)]" />
                                )}
                              </span>
                            ))}
                            {group.length > 3 && (
                              <span className="mt-1.5 block text-[var(--theme-muted,#6b7280)]">
                                외 {group.length - 3}개
                              </span>
                            )}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                />
              ) : (
                <div
                  className={`${playerStyles.viewport} relative flex aspect-video w-full items-center justify-center`}
                >
                  <div className="flex flex-col items-center gap-3 px-6 text-center">
                    <img
                      src={uploadIcon}
                      alt=""
                      width="23"
                      height="23"
                      className="brightness-0 invert"
                    />
                    <p className="text-[18px] font-semibold">작업할 영상을 선택해 주세요</p>
                    <p className="text-[13px] text-[var(--theme-muted,#aab3c1)]">
                      영상 파일을 끌어오거나 파일 선택 버튼을 누르세요.
                    </p>
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className={`mt-2 rounded-[7px] bg-[#2563eb] px-5 py-2.5 text-[14px] font-semibold hover:bg-[#1d4ed8] ${commonStyles.focus}`}
                    >
                      영상 파일 선택
                    </button>
                  </div>
                </div>
              )}
            </section>
            {error && (
              <p role="alert" className="mt-3 text-[13px] text-[var(--theme-danger,#e64c50)]">
                {error}
              </p>
            )}
            <div className="mt-3 text-[12px] text-[var(--theme-muted,#6b7280)]">
              {viewedVersionLabel && <span>{viewedVersionLabel} · </span>}
              <span className="min-w-0 truncate" title={video?.name}>
                {video?.name ?? '선택한 영상 없음'}
              </span>
            </div>
          </div>

          <aside className="min-w-0 min-[1100px]:col-start-2 min-[1100px]:row-span-2 min-[1100px]:row-start-1">
            <div
              role="tablist"
              aria-label="작업 정보"
              className="grid grid-cols-2 rounded-[8px] border border-[var(--theme-border,#e3e6eb)]"
              onKeyDown={(event) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
                event.preventDefault()
                const next =
                  event.key === 'Home'
                    ? 'issues'
                    : event.key === 'End'
                      ? 'versions'
                      : activeTab === 'issues'
                        ? 'versions'
                        : 'issues'
                setActiveTab(next)
                document.getElementById(`${tabId}-${next}`)?.focus()
              }}
            >
              <button
                id={`${tabId}-issues`}
                type="button"
                role="tab"
                aria-selected={activeTab === 'issues'}
                aria-controls={`${tabId}-panel`}
                tabIndex={activeTab === 'issues' ? 0 : -1}
                onClick={() => setActiveTab('issues')}
                className={`h-[52px] border-b-2 text-[15px] font-semibold ${activeTab === 'issues' ? 'border-[var(--theme-focus,#2563eb)] text-[var(--theme-link,#2563eb)]' : 'border-transparent text-[var(--theme-muted,#6b7280)]'} ${commonStyles.focus}`}
              >
                이슈
              </button>
              <button
                id={`${tabId}-versions`}
                data-tutorial="review-versions"
                type="button"
                role="tab"
                aria-selected={activeTab === 'versions'}
                aria-controls={`${tabId}-panel`}
                tabIndex={activeTab === 'versions' ? 0 : -1}
                onClick={() => setActiveTab('versions')}
                className={`h-[52px] border-b-2 text-[15px] font-semibold ${activeTab === 'versions' ? 'border-[var(--theme-focus,#2563eb)] text-[var(--theme-link,#2563eb)]' : 'border-transparent text-[var(--theme-muted,#6b7280)]'} ${commonStyles.focus}`}
              >
                버전
              </button>
            </div>
            <div
              id={`${tabId}-panel`}
              role="tabpanel"
              aria-labelledby={`${tabId}-${activeTab}`}
              className="pt-5"
            >
              {activeTab === 'issues' ? (
                <>
                  <h2 className="text-[20px] font-semibold">
                    {viewedVersionLabel ? `${viewedVersionLabel} 검토` : '검토할 구간'}
                  </h2>
                  <p className="mt-1 text-[13px] text-[var(--theme-muted,#6b7280)]">
                    이슈를 확인하고 현재 시점에 의견을 남겨 보세요.
                  </p>
                  {reviewSaveState?.status === 'error' ? (
                    <p role="alert" className="mt-3 text-[13px] text-[var(--theme-danger,#e64c50)]">
                      {reviewSaveState.message}
                    </p>
                  ) : (
                    reviewSaveState && (
                      <p role="status" className="mt-3 text-[13px] text-[var(--theme-muted,#6b7280)]">
                        {reviewSaving ? '저장 중입니다.' : '저장했습니다.'}
                      </p>
                    )
                  )}
                </>
              ) : null}
              {video && (
                <div data-tutorial="review-ai" hidden={activeTab !== 'issues'}>
                  {projectId && issueVersionId ? (
                    <ProjectAnalysisReview
                      key={`${projectId}/${issueVersionId}/${user?.id ?? ''}`}
                      projectId={projectId}
                      versionId={issueVersionId}
                      userId={user?.id}
                      canEdit={serverProject?.accessLevel === 'EDITOR' || serverProject?.accessLevel === 'MANAGER'}
                      onSeek={seekTo}
                    />
                  ) : exampleAnalysis ? (
                    <AIReviewCard
                      variant="project"
                      analysisStatusLabel="분석 예시"
                      timecode={formatTime(exampleAnalysis.time)}
                      message={exampleAnalysis.message}
                      onViewEvidence={() => seekTo(exampleAnalysis.time)}
                      className="mt-5 w-full"
                    />
                  ) : (
                    <AIReviewCard variant="project" status="unavailable" className="mt-5 w-full" />
                  )}
                </div>
              )}
              {activeTab === 'issues' ? (
                <>
                  <button
                    type="button"
                    data-tutorial="review-add-issue"
                    disabled={
                      !video || !duration || !issueListReady || reviewSaving || revisionSaving
                    }
                    onClick={() => {
                      videoRef.current?.pause()
                      setIssueDraftTime(videoRef.current?.currentTime ?? 0)
                      dispatchPositionPicker({ type: 'cancel' })
                      setIssueFormOpen(true)
                      setIssueError('')
                    }}
                    className={`mt-5 w-full rounded-[8px] border border-[var(--theme-border,#e3e6eb)] px-4 py-3 text-[13px] font-semibold text-[var(--theme-link,#2563eb)] hover:border-[var(--theme-focus,#2563eb)] disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
                  >
                    현재 시점에 이슈 추가
                  </button>
                  {issueFormOpen && (
                    <form
                      className="mt-3 space-y-3 rounded-[9px] border border-[var(--theme-border,#e3e6eb)] p-4"
                      onSubmit={(event) => {
                        event.preventDefault()
                        addIssue()
                      }}
                    >
                      <label
                        htmlFor={`${tabId}-issue-title`}
                        className="block text-[13px] font-semibold"
                      >
                        {formatTime(positionSelection?.time ?? issueDraftTime ?? 0)} 이슈 제목
                      </label>
                      <input
                        id={`${tabId}-issue-title`}
                        value={issueTitle}
                        disabled={reviewSaving}
                        onChange={(event) => {
                          setIssueTitle(event.target.value)
                          setIssueError('')
                        }}
                        maxLength={200}
                        placeholder="예: 자막 확인"
                        aria-invalid={Boolean(issueError)}
                        className={`w-full rounded-[8px] border border-[var(--theme-control-border,#cad5e4)] px-3 py-2.5 text-[13px] ${commonStyles.focus}`}
                      />
                      {issueError && (
                        <p role="alert" className="text-[12px] text-[var(--theme-danger,#e64c50)]">
                          {issueError}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          ref={positionButtonRef}
                          type="button"
                          disabled={positionPickingDisabled}
                          aria-pressed={pickingPosition}
                          aria-describedby={
                            pickingPosition || !serverBacked ? `${tabId}-position-help` : undefined
                          }
                          onClick={() => {
                            videoRef.current?.pause()
                            dispatchPositionPicker({ type: 'start' })
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--theme-border,#e3e6eb)] px-2.5 py-1.5 text-[13px] text-[var(--theme-link,#2563eb)] hover:border-[var(--theme-focus,#2563eb)] aria-pressed:bg-[var(--theme-selected,#eff5ff)] disabled:opacity-60 ${commonStyles.focus}`}
                        >
                          <PositionIcon crosshair />
                          좌표 지정
                        </button>
                        {pickingPosition && (
                          <button
                            type="button"
                            disabled={reviewSaving}
                            onClick={cancelPositionPicker}
                            className={`rounded-[8px] px-2 py-1.5 text-[13px] text-[var(--theme-muted,#6b7280)] hover:underline disabled:opacity-60 ${commonStyles.focus}`}
                          >
                            좌표 지정 취소
                          </button>
                        )}
                      </div>
                      {(pickingPosition || !serverBacked) && (
                        <p
                          id={`${tabId}-position-help`}
                          aria-live="polite"
                          className="text-[12px] text-[var(--theme-muted,#6b7280)]"
                        >
                          {pickingPosition && (
                            <span className="block">
                              {positionSelection
                                ? '영상에서 좌표를 다시 지정할 수 있습니다.'
                                : '영상에서 표시할 위치를 선택해 주세요.'}
                            </span>
                          )}
                          {!serverBacked &&
                            '좌표 이슈는 현재 화면에만 표시되며 새로고침하면 사라집니다.'}
                        </p>
                      )}
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={reviewSaving}
                          onClick={() => {
                            setIssueFormOpen(false)
                            setIssueDraftTime(null)
                            dispatchPositionPicker({ type: 'cancel' })
                            setIssueTitle('')
                            setIssueError('')
                          }}
                          className={`rounded-[8px] border border-[var(--theme-border,#e3e6eb)] px-3 py-2 text-[13px] ${commonStyles.focus}`}
                        >
                          취소
                        </button>
                        <button
                          type="submit"
                          disabled={reviewSaving || revisionSaving || (pickingPosition && !positionSelection)}
                          className={`rounded-[8px] bg-[#2563eb] px-3 py-2 text-[13px] font-semibold text-white disabled:opacity-60 ${commonStyles.focus}`}
                        >
                          추가
                        </button>
                      </div>
                    </form>
                  )}
                  {activeIssueList?.error ? (
                    <div className="mt-4 text-[13px]">
                      <p role="alert" className="text-[var(--theme-danger,#e64c50)]">
                        {activeIssueList.error}
                      </p>
                      <button
                        type="button"
                        className="mt-2 text-[var(--theme-link,#2563eb)] underline"
                        onClick={() => setIssueLoadAttempt((attempt) => attempt + 1)}
                      >
                        이슈 다시 불러오기
                      </button>
                    </div>
                  ) : versionsLoading || (issueScope && !activeIssueList) ? (
                    <div className="mt-4">
                      <ReviewListSkeleton label="이슈를 불러오는 중입니다." />
                    </div>
                  ) : serverBacked && !issueVersionId ? (
                    <p className="mt-4 text-[13px] text-[var(--theme-muted,#6b7280)]">
                      서버에 등록된 영상 버전이 있어야 이슈를 작성할 수 있습니다.
                    </p>
                  ) : issues.length ? (
                    <div className="mt-4 space-y-2">
                      {issues.map((issue) => {
                        const editingInCard =
                          editingIssueId === issue.id && issueEditor?.placement === 'card'
                        return (
                          <IssueRow
                            key={issue.id}
                            timecode={formatIssueTime(issue.time)}
                            title={issue.title}
                            description={issue.description}
                            author={issue.author}
                            avatarUrl={avatarFor(issue.ownerId)}
                            commentCount={issue.commentCount}
                            hasPosition={isCommentPosition(issue.position)}
                            selected={selectedIssueId === issue.id}
                            editor={
                              editingInCard && (
                                <form
                                  className="min-w-0 flex-1 space-y-2"
                                  onSubmit={(event) => {
                                    event.preventDefault()
                                    saveIssueEdit()
                                  }}
                                >
                                  <input
                                    ref={issueEditInputRef}
                                    aria-label="이슈 제목"
                                    aria-invalid={Boolean(issueEditError)}
                                    value={issueEditTitle}
                                    disabled={reviewSaving}
                                    maxLength={200}
                                    onChange={(event) => {
                                      setIssueEditTitle(event.target.value)
                                      setIssueEditError('')
                                    }}
                                    className={`w-full rounded-[6px] border border-[var(--theme-control-border,#cad5e4)] bg-[var(--theme-surface,#fff)] px-2 py-1.5 text-[16px] ${commonStyles.focus}`}
                                  />
                                  {issueEditError && (
                                    <p role="alert" className="text-[12px] text-[var(--theme-danger,#e64c50)]">
                                      {issueEditError}
                                    </p>
                                  )}
                                  <div className="flex justify-end gap-2 text-[12px]">
                                    <button
                                      type="button"
                                      disabled={reviewSaving}
                                      onClick={() => setIssueEditor(null)}
                                      className={`rounded-[6px] border border-[var(--theme-border,#e3e6eb)] bg-[var(--theme-surface,#fff)] px-2 py-1 ${commonStyles.focus}`}
                                    >
                                      취소
                                    </button>
                                    <button
                                      type="submit"
                                      disabled={reviewSaving || revisionSaving}
                                      className={`rounded-[6px] theme-primary bg-[#2563eb] px-2 py-1 font-semibold text-white disabled:opacity-60 ${commonStyles.focus}`}
                                    >
                                      저장
                                    </button>
                                  </div>
                                </form>
                              )
                            }
                            thread={
                              <IssueCommentThread
                                projectId={serverBacked ? projectId : undefined}
                                issueId={issue.id}
                                ownerId={ownerId}
                                author={author}
                                initialComments={issue.comments}
                                avatarFor={avatarFor}
                                disabled={reviewSaving || revisionSaving}
                                onCommentsChange={(comments) =>
                                  changeIssue(issue.id, (current) => ({
                                    ...current,
                                    comments,
                                    commentCount: comments.length,
                                  }))
                                }
                              />
                            }
                            onSelect={() => selectIssue(issue)}
                            actionsDisabled={reviewSaving || revisionSaving}
                            onEdit={
                              issue.ownerId === ownerId
                                ? () => beginIssueEdit(issue, 'card')
                                : undefined
                            }
                            onDelete={
                              issue.ownerId === ownerId ? () => deleteIssue(issue) : undefined
                            }
                          />
                        )
                      })}
                    </div>
                  ) : (
                    <p className="mt-4 rounded-[9px] border border-[var(--theme-border,#e3e6eb)] px-4 py-8 text-center text-[13px] text-[var(--theme-muted,#6b7280)]">
                      아직 등록된 이슈가 없습니다.
                    </p>
                  )}
                </>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[18px] font-semibold">영상 버전</h2>
                      <p className="mt-1 text-[12px] text-[var(--theme-muted,#6b7280)]">
                        {serverBacked
                          ? '버전을 선택하면 해당 영상과 검토 내역이 열립니다. 새 버전을 등록하면 현재 영상으로 지정됩니다.'
                          : '기존 영상은 수정본 검토가 끝날 때까지 유지됩니다.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!serverBacked || versionsLoading || versionDownloading}
                      onClick={() => void downloadLatestVersion()}
                      className={`rounded-[6px] border border-[var(--theme-control-border,#cbd5e1)] bg-[var(--theme-surface,#fff)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--theme-muted,#334155)] enabled:hover:border-[var(--theme-focus,#2563eb)] enabled:hover:text-[var(--theme-link,#2563eb)] disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
                    >
                      {versionDownloading ? '다운로드 중…' : '최신 버전 다운로드'}
                    </button>
                  </div>
                  {versionDownloadError && (
                    <p role="alert" className="text-[12px] text-[var(--theme-danger,#e64c50)]">
                      {versionDownloadError}
                    </p>
                  )}
                  {activeVersionSelection?.pending && (
                    <p role="status" className="text-[12px] text-[var(--theme-muted,#6b7280)]">
                      선택한 영상 버전을 불러오는 중입니다…
                    </p>
                  )}
                  {activeVersionSelection?.error && (
                    <p role="alert" className="text-[12px] text-[var(--theme-danger,#e64c50)]">
                      {activeVersionSelection.error}
                    </p>
                  )}
                  {reviewReady && revisionFile && !serverBacked && (
                    <div className="rounded-[10px] border border-[var(--theme-warning-border,#eadcc2)] bg-[var(--theme-warning-surface,#fffcf7)] p-4 text-[13px]">
                      <p className="font-semibold">변경 제안 준비됨</p>
                      <p className="mt-2 break-all text-[var(--theme-muted,#6b7280)]">{revisionFile.name}</p>
                      <p className="mt-2 text-[var(--theme-warning,#986920)]">
                        현재 브라우저에만 보관됩니다. 서버 검토 요청은 아직 연결되지 않았습니다.
                      </p>
                    </div>
                  )}
                  {versionsLoading && (
                    <ReviewListSkeleton variant="version" label="영상 버전을 불러오는 중입니다." />
                  )}
                  {!versionsLoading &&
                    video &&
                    (versions.length === 0 || (serverBacked && !video.shared)) && (
                      <VersionRow
                        title={serverBacked && !video.shared ? '선택한 영상' : 'Version 01'}
                        detail={video.name}
                        isCurrent={!serverBacked || Boolean(video.shared)}
                        onSelect={() =>
                          videoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                        }
                        className="w-full"
                      />
                    )}
                  {!versionsLoading && !video && versions.length === 0 && (
                    <p className="rounded-[9px] border border-[var(--theme-border,#e3e6eb)] px-4 py-8 text-center text-[13px] text-[var(--theme-muted,#6b7280)]">
                      기존 영상을 먼저 선택해 주세요.
                    </p>
                  )}
                  {[...versions]
                    .sort((a, b) => a.versionNumber - b.versionNumber)
                    .filter((version) => version.projectId === projectId)
                    .map((version) => (
                      <VersionRow
                        key={version.id}
                        title={`Version ${String(version.versionNumber).padStart(2, '0')}`}
                        detail={version.fileName}
                        isCurrent={version.isCurrent}
                        isSelected={issueVersionId === version.id}
                        disabled={activeVersionSelection?.pending || reviewSaving || checklistSaving || revisionSaving}
                        onSelect={() => void viewServerVersion(version)}
                        className="w-full"
                      />
                    ))}
                  <section className="space-y-2 border-t border-[var(--theme-border,#e3e6eb)] pt-5">
                    <h3 className="text-[18px] font-semibold">수정 영상 파일</h3>
                    <p className="text-[12px] text-[var(--theme-muted,#6b7280)]">
                      {uploadBlocked
                        ? projectUploadHint
                        : serverBacked
                          ? '등록하면 새 영상이 바로 현재 버전이 됩니다.'
                          : '검토받을 새 영상 파일을 등록하세요.'}
                    </p>
                    <div
                      onDragOver={(event) => {
                        event.preventDefault()
                        if (!revisionDisabled) setRevisionDragging(true)
                      }}
                      onDragLeave={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget as Node))
                          setRevisionDragging(false)
                      }}
                      onDrop={(event) => {
                        event.preventDefault()
                        setRevisionDragging(false)
                        if (!revisionDisabled) selectRevision(event.dataTransfer.files[0])
                      }}
                      className={`rounded-[10px] border border-[var(--theme-border,#e3e6eb)] bg-[var(--theme-surface,#fff)] p-4 ${revisionDragging ? 'ring-2 ring-[var(--theme-focus,#2563eb)]' : ''}`}
                    >
                      <button
                        type="button"
                        disabled={revisionDisabled}
                        onClick={() => revisionInputRef.current?.click()}
                        className={`flex h-[140px] w-full flex-col items-center justify-center gap-2 rounded-[8px] border border-[var(--theme-control-border,#cad5e4)] bg-[var(--theme-canvas,#f8fafc)] px-3 text-center hover:border-[var(--theme-focus,#2563eb)] disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
                      >
                        <img src={uploadIcon} alt="" className="theme-icon" width="23" height="23" />
                        <span className="text-[14px] font-medium">
                          {revisionFile?.name ?? '수정된 영상 업로드'}
                        </span>
                        <span className="text-[12px] text-[var(--theme-muted,#6b7280)]">
                          영상 파일을 끌어놓거나 선택하세요.
                        </span>
                      </button>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[12px] text-[var(--theme-muted,#6b7280)]">MP4 파일</span>
                        <button
                          type="button"
                          disabled={revisionDisabled}
                          onClick={() => revisionInputRef.current?.click()}
                          className={`rounded-[8px] theme-primary bg-[#2563eb] px-4 py-2.5 text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
                        >
                          파일 선택
                        </button>
                      </div>
                    </div>
                    {revisionCancelling ? (
                      <p role="status" className="text-[13px]">
                        영상 업로드를 취소하는 중입니다.
                      </p>
                    ) : revisionSaving && revisionFile ? (
                      <VideoUploadProgress
                        confirmedBytes={revisionConfirmedBytes}
                        totalBytes={revisionFile.size}
                        registering={revisionRegistering}
                        registrationLabel="새 영상 버전을 등록하는 중입니다."
                      />
                    ) : null}
                    {revisionSaving && !revisionRegistering && !revisionCancelling && (
                      <button
                        type="button"
                        onClick={() => {
                          setRevisionCancelling(true)
                          revisionUpload.current?.abort()
                        }}
                        className={`rounded-[8px] border border-[var(--theme-border,#e3e6eb)] px-4 py-2 text-[14px] font-semibold ${commonStyles.focus}`}
                      >
                        업로드 취소
                      </button>
                    )}
                    {revisionError && (
                      <p role="alert" className="text-[12px] text-[var(--theme-danger,#e64c50)]">
                        {revisionError}
                      </p>
                    )}
                    {revisionFile && (
                      <button
                        type="button"
                        disabled={revisionDisabled || reviewReady || checklistSaving}
                        onClick={() => {
                          if (serverBacked) void registerRevision()
                          else setReviewReady(true)
                        }}
                        className={`w-full rounded-[8px] border border-[var(--theme-focus,#2563eb)] px-4 py-3 text-[14px] font-semibold text-[var(--theme-link,#2563eb)] disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
                      >
                        {serverBacked
                          ? '새 버전 등록'
                          : reviewReady
                            ? '검토 요청 준비됨'
                            : '수정본 검토 요청 준비'}
                      </button>
                    )}
                  </section>
                  <section className="space-y-2 border-t border-[var(--theme-border,#e3e6eb)] pt-5">
                    <h3 className="text-[18px] font-semibold">썸네일</h3>
                    <p className="text-[12px] text-[var(--theme-muted,#6b7280)]">
                      프로젝트에 표시할 썸네일 이미지를 등록합니다.
                    </p>
                    <ThumbnailDropzone
                      onFileSelect={saveThumbnail}
                      imageUrl={thumbnailUrl ?? settingsValue.imageUrl}
                      disabled={thumbnailSaving || uploadBlocked}
                      className="w-full"
                    />
                    {thumbnailSaving && <p role="status">썸네일 저장 중입니다.</p>}
                    {thumbnailError && (
                      <p role="alert" className="text-[var(--theme-danger,#e64c50)]">
                        {thumbnailError}
                      </p>
                    )}
                  </section>
                </div>
              )}
            </div>
            {activeTab === 'issues' && (
              <section className="mt-8 border-t border-[var(--theme-border,#e3e6eb)] pt-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[17px] font-semibold">수정 체크리스트</h2>
                  {checklistReady && checks.length > 0 && (
                    <span className="text-[12px] text-[var(--theme-muted,#6b7280)]">
                      {checks.filter((item) => item.checked).length} / {checks.length}
                    </span>
                  )}
                </div>
                <div className="mt-3 space-y-2">
                  {checklistReady &&
                    checks.map((item) => (
                      <div
                        key={item.id}
                        className="relative flex min-h-7 items-center gap-3 text-[13px]"
                      >
                        {checklistEdit?.id === item.id ? (
                          <>
                            <input
                              type="checkbox"
                              checked={item.checked}
                              disabled
                              aria-label={`${item.label} 완료 상태`}
                              className="theme-review-checkbox size-4 shrink-0 accent-[var(--theme-focus,#2563eb)]"
                            />
                            <input
                              ref={checklistEditInput}
                              type="text"
                              aria-label="체크리스트 항목 수정"
                              value={checklistEdit.label}
                              maxLength={200}
                              enterKeyHint="done"
                              readOnly={checklistSaving || revisionSaving}
                              onChange={(event) =>
                                setChecklistEdit({ id: item.id, label: event.target.value })
                              }
                              onKeyDown={(event) =>
                                handleChecklistKey(
                                  event,
                                  () => void updateChecklistItem(),
                                  () => {
                                    if (!checklistSaving) setChecklistEdit(null)
                                  },
                                )
                              }
                              className={`min-w-0 flex-1 rounded-[4px] bg-transparent py-1 ${commonStyles.focus}`}
                            />
                            <button
                              type="button"
                              disabled={checklistSaving}
                              onClick={() => setChecklistEdit(null)}
                              className={`shrink-0 text-[12px] text-[var(--theme-muted,#6b7280)] hover:underline ${commonStyles.focus}`}
                            >
                              취소
                            </button>
                            <button
                              type="button"
                              disabled={
                                checklistSaving || revisionSaving || !checklistEdit.label.trim()
                              }
                              onClick={() => void updateChecklistItem()}
                              className={`shrink-0 text-[12px] text-[var(--theme-link,#2563eb)] hover:underline disabled:opacity-50 ${commonStyles.focus}`}
                            >
                              저장
                            </button>
                          </>
                        ) : (
                          <>
                            <label className="flex min-h-7 min-w-0 flex-1 cursor-pointer items-center gap-3 pr-9">
                              <input
                                type="checkbox"
                                checked={item.checked}
                                disabled={checklistSaving || revisionSaving}
                                onChange={() => void toggleCheck(item.id)}
                                className="theme-review-checkbox size-4 shrink-0 accent-[var(--theme-focus,#2563eb)]"
                              />
                              <span className="min-w-0 break-words">{item.label}</span>
                            </label>
                            <ReviewActions
                              label={`${item.label} 더보기`}
                              className="absolute top-0 right-0"
                              disabled={checklistSaving || revisionSaving}
                              onEdit={() => {
                                setChecklistError('')
                                setChecklistEdit({ id: item.id, label: item.label })
                              }}
                              onDelete={() => void deleteChecklistItem(item.id)}
                            />
                          </>
                        )}
                      </div>
                    ))}
                  <label className="flex min-h-7 items-center gap-3 text-[13px]">
                    <span
                      aria-hidden="true"
                      className="size-4 shrink-0 rounded-[3px] border border-[var(--theme-control-border,#a7afb9)]"
                    />
                    <input
                      type="text"
                      aria-label="체크리스트 항목 추가"
                      placeholder="항목을 입력하고 Enter"
                      value={checklistDraft}
                      maxLength={200}
                      enterKeyHint="done"
                      disabled={!checklistReady || revisionSaving}
                      onChange={(event) => setChecklistDraft(event.target.value)}
                      onKeyDown={(event) =>
                        handleChecklistKey(event, () => void addChecklistItem())
                      }
                      className={`min-w-0 flex-1 rounded-[4px] bg-transparent py-1 placeholder:text-[var(--theme-muted,#6b7280)] disabled:opacity-60 ${commonStyles.focus}`}
                    />
                  </label>
                </div>
                {issueVersionId && !checklistReady && !checklistError && (
                  <p role="status" className="mt-2 text-[12px] text-[var(--theme-muted,#6b7280)]">
                    체크리스트를 불러오는 중입니다.
                  </p>
                )}
                {checklistError && (
                  <p role="alert" className="mt-3 text-[12px] text-[var(--theme-danger,#e64c50)]">
                    {checklistError}
                  </p>
                )}
              </section>
            )}
          </aside>

          <div className="min-w-0 min-[1100px]:col-start-1 min-[1100px]:row-start-2">
            {activeTab === 'issues' ? (
              <section>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--theme-border,#e3e6eb)] pb-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-[20px] font-semibold">선택한 장면</h2>
                    {selectedIssue && (
                      <span className="rounded-[6px] bg-[var(--theme-selected,#eff5ff)] px-3 py-1 text-[12px] font-medium text-[var(--theme-link,#2563eb)]">
                        {formatIssueTime(selectedIssue.time)}
                      </span>
                    )}
                  </div>
                  {selectedIssue && (
                    <span className="text-[12px] text-[var(--theme-muted,#6b7280)]">
                      {issues.findIndex((issue) => issue.id === selectedIssue.id) + 1} /{' '}
                      {issues.length}
                    </span>
                  )}
                </div>
                {video && (
                  <div className="space-y-4 border-b border-[var(--theme-border,#e3e6eb)] py-5">
                    <h3 className="text-[21px] font-semibold">AI 검토 의견</h3>
                    <p className="text-[14px] text-[var(--theme-muted,#6b7280)]">
                      이 영상의 AI 검토 결과는 아직 연결되지 않았습니다.
                    </p>
                    <div className="flex flex-wrap gap-2 rounded-[8px] bg-[var(--theme-canvas,#f8fafc)] px-4 py-3 text-[13px]">
                      <span className="font-semibold text-[var(--theme-link,#2563eb)]">수정 제안</span>
                      <span className="text-[var(--theme-muted,#6b7280)]">검토 결과가 연결되면 표시됩니다.</span>
                    </div>
                    <p className="text-[12px] text-[var(--theme-muted,#6b7280)]">
                      AI 결과는 영상 심사 결과를 보장하지 않는 검토용 조언입니다.
                    </p>
                  </div>
                )}
                {selectedIssue ? (
                  <div className="space-y-5 py-5">
                    {editingIssueId === selectedIssue.id && issueEditor?.placement === 'detail' ? (
                      <form
                        className="space-y-3 rounded-[8px] border border-[var(--theme-border,#e3e6eb)] p-4"
                        onSubmit={(event) => {
                          event.preventDefault()
                          saveIssueEdit()
                        }}
                      >
                        <label
                          htmlFor={`${tabId}-issue-edit`}
                          className="block text-[13px] font-semibold"
                        >
                          이슈 제목
                        </label>
                        <input
                          id={`${tabId}-issue-edit`}
                          ref={issueEditInputRef}
                          value={issueEditTitle}
                          disabled={reviewSaving}
                          maxLength={200}
                          onChange={(event) => {
                            setIssueEditTitle(event.target.value)
                            setIssueEditError('')
                          }}
                          aria-invalid={Boolean(issueEditError)}
                          className={`w-full rounded-[8px] border border-[var(--theme-control-border,#cad5e4)] bg-[var(--theme-surface,#fff)] px-3 py-2.5 text-[14px] ${commonStyles.focus}`}
                        />
                        <div className="flex flex-wrap items-center gap-3 text-[13px]">
                          <span>표시 시점 {formatIssueTime(issueEditTime)}</span>
                          <button
                            type="button"
                            disabled={reviewSaving}
                            onClick={() => {
                              videoRef.current?.pause()
                              setIssueEditTime(videoRef.current?.currentTime ?? 0)
                            }}
                            className={`text-[var(--theme-link,#2563eb)] hover:underline ${commonStyles.focus}`}
                          >
                            현재 재생 위치로 변경
                          </button>
                        </div>
                        {issueEditError && (
                          <p role="alert" className="text-[12px] text-[var(--theme-danger,#e64c50)]">
                            {issueEditError}
                          </p>
                        )}
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={reviewSaving}
                            onClick={() => setIssueEditor(null)}
                            className={`rounded-[8px] border border-[var(--theme-border,#e3e6eb)] px-4 py-2 text-[13px] ${commonStyles.focus}`}
                          >
                            취소
                          </button>
                          <button
                            type="submit"
                            disabled={reviewSaving || revisionSaving}
                            className={`rounded-[8px] bg-[#2563eb] px-4 py-2 text-[13px] font-semibold text-white ${commonStyles.focus}`}
                          >
                            저장
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-[21px] font-semibold">{selectedIssue.title}</h3>
                          <p className="mt-2 text-[14px] text-[var(--theme-muted,#6b7280)]">
                            {selectedIssue.author}님이 남긴 검토 항목입니다.
                          </p>
                          {selectedIssue.description && (
                            <p className="mt-2 text-[14px] break-words whitespace-pre-wrap">
                              {selectedIssue.description}
                            </p>
                          )}
                        </div>
                        {selectedIssue.ownerId === ownerId && (
                          <div className="flex shrink-0 gap-3 text-[12px]">
                            <button
                              type="button"
                              disabled={reviewSaving}
                              onClick={() => beginIssueEdit(selectedIssue, 'detail')}
                              aria-label="선택한 이슈 수정"
                              className={`text-[var(--theme-link,#2563eb)] hover:underline ${commonStyles.focus}`}
                            >
                              수정
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteIssue(selectedIssue)}
                              aria-label="선택한 이슈 삭제"
                              className={`text-[var(--theme-muted,#6b7280)] hover:text-[var(--theme-danger,#e64c50)] ${commonStyles.focus}`}
                            >
                              삭제
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : video ? (
                  <div className="mt-5 flex min-h-[82px] items-center gap-4 rounded-[8px] bg-[var(--theme-canvas,#f8fafc)] px-[18px] py-4 text-[13px]">
                    <span className="flex size-[33px] shrink-0 items-center justify-center rounded-full bg-[#2563eb] font-semibold text-white">
                      {author.slice(0, 1)}
                    </span>
                    <div>
                      <p className="font-semibold">팀 피드백</p>
                      <p className="mt-1 text-[var(--theme-muted,#6b7280)]">
                        {issues.length
                          ? '오른쪽 이슈의 댓글 버튼을 누르면 댓글을 확인할 수 있습니다.'
                          : '현재 영상 시점에 이슈를 추가하면 코멘트를 남길 수 있습니다.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="py-10 text-center text-[14px] text-[var(--theme-muted,#6b7280)]">
                    영상을 선택하면 해당 장면의 검토 내용을 확인할 수 있습니다.
                  </p>
                )}
                <p className="text-[12px] text-[var(--theme-muted,#6b7280)]">
                  {serverBacked
                    ? '등록된 이슈는 같은 영상 버전을 보는 팀원의 화면에 자동으로 반영됩니다.'
                    : '로컬에서 작성한 이슈와 코멘트는 이 화면을 벗어나면 사라집니다.'}
                </p>
              </section>
            ) : (
              <section className="space-y-5">
                <div className="flex items-center justify-between border-b border-[var(--theme-border,#e3e6eb)] pb-4">
                  <h2 className="text-[20px] font-semibold">보고 있는 영상</h2>
                  {video && (
                    <span className="rounded-[6px] bg-[var(--theme-selected,#eff5ff)] px-3 py-1 text-[12px] text-[var(--theme-link,#2563eb)]">
                      {viewedVersionLabel ?? 'Version 01'}
                    </span>
                  )}
                </div>
                {video ? (
                  <div className="grid grid-cols-2 gap-5 text-[13px] sm:grid-cols-4">
                    <div>
                      <p className="text-[var(--theme-muted,#6b7280)]">업로드 버전</p>
                      <p className="mt-2 font-medium">v{issueVersionId ? viewedVersion?.versionNumber : 1}</p>
                    </div>
                    <div>
                      <p className="text-[var(--theme-muted,#6b7280)]">영상 길이</p>
                      <p className="mt-2 font-medium">{formatTime(duration)}</p>
                    </div>
                    <div>
                      <p className="text-[var(--theme-muted,#6b7280)]">검토 상태</p>
                      <p className="mt-2 font-medium">
                        {!video.shared ? '로컬 작업' : viewedVersion?.isCurrent ? '현재 버전' : '이전 버전'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-[14px] text-[var(--theme-muted,#6b7280)]">
                    영상을 선택하면 버전 정보가 표시됩니다.
                  </p>
                )}
                <div className="rounded-[8px] bg-[var(--theme-canvas,#f8fafc)] p-[18px] text-[13px]">
                  <p className="font-semibold">버전 반영 과정</p>
                  <p className="mt-3 text-[var(--theme-muted,#6b7280)]">
                    {serverBacked
                      ? '수정본 선택 → 새 버전 등록 → 현재 영상 변경'
                      : '수정본 선택 → 검토 요청 → 승인 후 버전 기록'}
                  </p>
                  <p className="mt-2 text-[12px] text-[var(--theme-muted,#6b7280)]">
                    {serverBacked
                      ? '수정본을 등록하면 이전 영상은 버전 기록에 남습니다.'
                      : '현재는 파일을 브라우저에서만 선택할 수 있습니다.'}
                  </p>
                </div>
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
