import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import NavigationHeader from '../components/layout/NavigationHeader'
import { SIGNED_IN_NAVIGATION_LINKS } from '../components/layout/navigationLinks'
import uploadIcon from '../assets/icons/project-work/upload.svg'
import { commonStyles } from '../components/common/styles'
import { AIReviewCard, SceneRow, ThumbnailDropzone, VersionRow } from '../components/project-work'
import { ProjectSettingsDialog, type ProjectSettingsValue } from '../components/project-settings'
import type { ProjectStatus } from '../components/project/projectStatuses'
import { getCachedUser, logout } from '../services/auth'
import { ApiError, getApiErrorMessage } from '../services/api'
import { getLocalProject, updateLocalProject } from '../services/localProjects'
import {
  createProjectVersion,
  getProject,
  getProjectVersions,
  getVersionChecklist,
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
import { getTeam } from '../services/teams'

type LocalVideo = { name: string; url: string; shared?: boolean }
type WorkRouteState = {
  draftVideo?: LocalVideo
  projectId?: string
  serverBacked?: boolean
  teamKey?: string
  teamName?: string
  listPath?: string
}
type ReviewComment = { id: number; author: string; ownerId: string; text: string }
type ReviewIssue = {
  id: number
  time: number
  title: string
  author: string
  ownerId: string
  comments: ReviewComment[]
}

const defaultChecklist: ApiChecklistItem[] = [
  { id: 'review-scene', label: '문제 구간 다시 확인', checked: false },
  { id: 'review-expression', label: '수정할 표현 검토', checked: false },
  { id: 'review-final', label: '최종 영상 확인', checked: false },
]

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

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds)) return '00:00'
  const minutes = Math.floor(seconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

export default function ProjectWorkPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { projectId: pathProjectId } = useParams()
  const routeState = location.state as WorkRouteState | null
  const projectId = pathProjectId ?? routeState?.projectId
  const serverBacked = Boolean(pathProjectId || (routeState?.serverBacked && routeState.projectId))
  const initialVideo = routeState?.draftVideo
  const initialProject =
    routeState?.teamKey && routeState.projectId
      ? getLocalProject(routeState.teamKey, routeState.projectId)
      : undefined
  const user = getCachedUser()
  const inputRef = useRef<HTMLInputElement>(null)
  const revisionInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const playerRef = useRef<HTMLElement>(null)
  const nextId = useRef(0)
  const localVideoSelected = useRef(false)
  const tabId = useId()
  const [video, setVideo] = useState<LocalVideo | null>(initialVideo ?? null)
  const [project, setProject] = useState(initialProject)
  const [serverProject, setServerProject] = useState<ApiProject | null>(null)
  const [projectLoading, setProjectLoading] = useState(Boolean(pathProjectId))
  const [teamName, setTeamName] = useState(routeState?.teamName ?? '')
  const [projectNameOverride, setProjectNameOverride] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsSaving, setSettingsSaving] = useState(false)
  const [settingsError, setSettingsError] = useState('')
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
  const [dragging, setDragging] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [activeTab, setActiveTab] = useState<'issues' | 'versions'>('issues')
  const [checks, setChecks] = useState<ApiChecklistItem[]>(defaultChecklist)
  const [currentVersionId, setCurrentVersionId] = useState<string | null>(null)
  const [versions, setVersions] = useState<ApiProjectVersion[]>([])
  const currentVersion = versions.find((item) => item.isCurrent)
  const [checklistSaving, setChecklistSaving] = useState(false)
  const [checklistError, setChecklistError] = useState('')
  const [revisionFile, setRevisionFile] = useState<File | null>(null)
  const [revisionError, setRevisionError] = useState('')
  const [revisionDragging, setRevisionDragging] = useState(false)
  const [reviewReady, setReviewReady] = useState(false)
  const [revisionSaving, setRevisionSaving] = useState(false)
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null)
  const [thumbnailSaving, setThumbnailSaving] = useState(false)
  const [thumbnailError, setThumbnailError] = useState('')
  const [issues, setIssues] = useState<ReviewIssue[]>([])
  const [selectedIssueId, setSelectedIssueId] = useState<number | null>(null)
  const [issueFormOpen, setIssueFormOpen] = useState(false)
  const [issueDraftTime, setIssueDraftTime] = useState<number | null>(null)
  const [issueTitle, setIssueTitle] = useState('')
  const [commentDraft, setCommentDraft] = useState('')
  const [issueError, setIssueError] = useState('')
  const [editingIssueId, setEditingIssueId] = useState<number | null>(null)
  const [issueEditTitle, setIssueEditTitle] = useState('')
  const [issueEditTime, setIssueEditTime] = useState(0)
  const [issueEditError, setIssueEditError] = useState('')
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null)
  const [commentEditDraft, setCommentEditDraft] = useState('')
  const selectedIssue = issues.find((issue) => issue.id === selectedIssueId)
  const markerGroups = useMemo(() => {
    const groups = new Map<number, ReviewIssue[]>()
    for (const issue of issues) {
      const second = Math.floor(issue.time)
      groups.set(second, [...(groups.get(second) ?? []), issue])
    }
    return groups
  }, [issues])
  const author = user?.nickname?.trim() || '나'
  const ownerId = user?.id || 'local'
  const playedPercent =
    duration > 0 && Number.isFinite(duration)
      ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
      : 0
  const listPath =
    routeState?.listPath ??
    (serverProject ? `/teams/${encodeURIComponent(serverProject.teamId)}/projects` : '/teams')
  const currentTeamName = teamName || routeState?.teamName || '팀 목록'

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
        try {
          const teamResponse = await getTeam(loadedProject.teamId)
          if (active) setTeamName(teamResponse.team.name)
        } catch {
          if (active) setTeamName(routeState?.teamName ?? '팀 프로젝트 목록')
        }
      } catch (reason) {
        if (!active) return
        if (reason instanceof ApiError && reason.status === 401) {
          navigate('/login', { replace: true })
          return
        }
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
          navigate('/login', { replace: true })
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
        if (!active || localVideoSelected.current) return
        setVersions(versions)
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
        return getVersionChecklist(projectId, current.id).then(({ items }) => {
          if (active && !localVideoSelected.current) {
            setChecks(items.length ? items : defaultChecklist)
            setCurrentVersionId(current.id)
          }
        })
      })
      .catch((reason: unknown) => {
        if (active)
          setChecklistError(getApiErrorMessage(reason, '체크리스트를 불러오지 못했습니다.'))
      })
    return () => {
      active = false
    }
  }, [projectId, serverBacked, routeState?.teamKey])

  const toggleCheck = async (id: string) => {
    if (checklistSaving) return
    const next = checks.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    if (!serverBacked || !projectId) {
      setChecks(next)
      return
    }
    if (!currentVersionId) {
      setChecklistError('현재 영상 버전을 확인한 뒤 다시 시도해 주세요.')
      return
    }
    setChecklistError('')
    setChecklistSaving(true)
    try {
      const { items } = await saveVersionChecklist(projectId, currentVersionId, next)
      setChecks(items)
    } catch (reason) {
      setChecklistError(getApiErrorMessage(reason, '체크리스트를 저장하지 못했습니다.'))
    } finally {
      setChecklistSaving(false)
    }
  }

  const closeSettings = () => {
    if (settingsSaving) return
    if (temporaryImageUrl.current) URL.revokeObjectURL(temporaryImageUrl.current)
    temporaryImageUrl.current = null
    temporaryImageFile.current = null
    setSettingsError('')
    setSettingsOpen(false)
  }

  const saveSettings = async (next: ProjectSettingsValue) => {
    if (settingsSaving) return
    setSettingsError('')
    setSettingsSaving(true)
    try {
      let savedValue = { ...next, name: next.name.trim() }
      if (serverBacked && projectId) {
        const uploadedImage = temporaryImageFile.current
          ? await uploadProjectImage(temporaryImageFile.current)
          : undefined
        const { project: updated } = await updateProject(projectId, {
          name: savedValue.name,
          description: savedValue.description,
          status: statusToApi[savedValue.status],
          ...(uploadedImage
            ? { thumbnailUrl: resolveProjectMediaUrl(uploadedImage.url) }
            : {}),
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
        const uploaded = await uploadProjectImage(file)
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
    if (!file) return
    if (!file.type.startsWith('video/')) {
      setError('영상 파일을 선택해 주세요.')
      return
    }
    if (
      video &&
      (issues.length > 0 ||
        revisionFile ||
        checks.some((item) => item.checked) ||
        issueFormOpen ||
        issueTitle.trim() ||
        commentDraft.trim()) &&
      !window.confirm(
        '영상을 변경하면 이슈, 코멘트, 수정본과 체크리스트가 초기화됩니다. 계속할까요?',
      )
    ) {
      return
    }
    setError('')
    localVideoSelected.current = true
    setCurrentVersionId(null)
    setChecklistError('')
    setPlaying(false)
    setCurrentTime(0)
    setDuration(0)
    setRevisionFile(null)
    setReviewReady(false)
    setRevisionError('')
    setIssues([])
    setSelectedIssueId(null)
    setIssueFormOpen(false)
    setIssueDraftTime(null)
    setIssueTitle('')
    setCommentDraft('')
    setIssueError('')
    setEditingIssueId(null)
    setEditingCommentId(null)
    setIssueEditError('')
    setChecks(defaultChecklist)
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
    if (!file) return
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

  const registerRevision = async () => {
    if (!revisionFile || revisionSaving || !serverBacked || !projectId) return
    if (
      issues.length &&
      !window.confirm('새 버전을 등록하면 현재 화면의 이슈와 코멘트가 지워집니다. 계속할까요?')
    )
      return
    setRevisionError('')
    setRevisionSaving(true)
    try {
      const uploaded = await uploadProjectVideo(revisionFile)
      const { version } = await createProjectVersion(projectId, {
        videoUrl: resolveProjectMediaUrl(uploaded.url),
        fileName: uploaded.fileName,
      })
      const videoUrl = resolveProjectMediaUrl(version.videoUrl)
      setVersions((previous) => [
        version,
        ...previous.map((item) => ({ ...item, isCurrent: false })),
      ])
      setCurrentVersionId(version.id)
      setVideo({ name: version.fileName, url: videoUrl, shared: true })
      setPlaying(false)
      setCurrentTime(0)
      setDuration(0)
      setRevisionFile(null)
      setReviewReady(false)
      setIssues([])
      setSelectedIssueId(null)
      setIssueFormOpen(false)
      setIssueDraftTime(null)
      setIssueTitle('')
      setIssueError('')
      setEditingIssueId(null)
      setIssueEditError('')
      setEditingCommentId(null)
      setCommentDraft('')
      setChecks(defaultChecklist)
      setChecklistError('')
      localVideoSelected.current = false
      if (routeState?.teamKey) {
        const saved = updateLocalProject(routeState.teamKey, projectId, {
          videoName: version.fileName,
          videoUrl,
        })
        if (saved) setProject(saved)
      }
    } catch (reason) {
      setRevisionError(getApiErrorMessage(reason, '새 영상 버전을 등록하지 못했습니다.'))
    } finally {
      setRevisionSaving(false)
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
    setCurrentTime(time)
  }

  const selectIssue = (issue: ReviewIssue) => {
    setSelectedIssueId(issue.id)
    setCommentDraft('')
    setEditingIssueId(null)
    setEditingCommentId(null)
    seekTo(issue.time)
  }

  const addIssue = () => {
    const title = issueTitle.trim()
    if (!title) {
      setIssueError('이슈 제목을 입력해 주세요.')
      return
    }
    if (!video || issueDraftTime === null || !Number.isFinite(duration) || duration <= 0) return
    const id = ++nextId.current
    const issue: ReviewIssue = {
      id,
      time: Math.min(issueDraftTime, duration),
      title,
      author,
      ownerId,
      comments: [],
    }
    setIssues((previous) => [...previous, issue].sort((a, b) => a.time - b.time))
    setSelectedIssueId(id)
    setIssueTitle('')
    setIssueError('')
    setIssueFormOpen(false)
    setIssueDraftTime(null)
    setCommentDraft('')
  }

  const addComment = () => {
    const text = commentDraft.trim()
    if (!selectedIssue || !text) return
    const comment: ReviewComment = { id: ++nextId.current, author, ownerId, text }
    setIssues((previous) =>
      previous.map((issue) =>
        issue.id === selectedIssue.id
          ? { ...issue, comments: [...issue.comments, comment] }
          : issue,
      ),
    )
    setCommentDraft('')
  }

  const beginIssueEdit = (issue: ReviewIssue) => {
    if (issue.ownerId !== ownerId) return
    setIssueEditTitle(issue.title)
    setIssueEditTime(issue.time)
    setIssueEditError('')
    setEditingIssueId(issue.id)
  }

  const saveIssueEdit = () => {
    if (!selectedIssue || selectedIssue.ownerId !== ownerId) return
    const title = issueEditTitle.trim()
    if (!title) {
      setIssueEditError('이슈 제목을 입력해 주세요.')
      return
    }
    const time = Math.min(Math.max(issueEditTime, 0), duration)
    setIssues((previous) =>
      previous
        .map((issue) => (issue.id === selectedIssue.id ? { ...issue, title, time } : issue))
        .sort((a, b) => a.time - b.time),
    )
    setEditingIssueId(null)
    setIssueEditError('')
  }

  const deleteIssue = (issue: ReviewIssue) => {
    if (issue.ownerId !== ownerId) return
    if (!window.confirm('이슈와 여기에 달린 코멘트를 삭제할까요?')) return
    setIssues((previous) => previous.filter((item) => item.id !== issue.id))
    if (selectedIssueId === issue.id) {
      setSelectedIssueId(null)
      setCommentDraft('')
      setEditingCommentId(null)
    }
    if (editingIssueId === issue.id) setEditingIssueId(null)
  }

  const beginCommentEdit = (comment: ReviewComment) => {
    if (comment.ownerId !== ownerId) return
    setEditingCommentId(comment.id)
    setCommentEditDraft(comment.text)
  }

  const saveCommentEdit = () => {
    if (!selectedIssue || editingCommentId === null) return
    const text = commentEditDraft.trim()
    if (!text) return
    setIssues((previous) =>
      previous.map((issue) =>
        issue.id === selectedIssue.id
          ? {
              ...issue,
              comments: issue.comments.map((comment) =>
                comment.id === editingCommentId && comment.ownerId === ownerId
                  ? { ...comment, text }
                  : comment,
              ),
            }
          : issue,
      ),
    )
    setEditingCommentId(null)
    setCommentEditDraft('')
  }

  const deleteComment = (commentId: number) => {
    if (!selectedIssue) return
    setIssues((previous) =>
      previous.map((issue) =>
        issue.id === selectedIssue.id
          ? {
              ...issue,
              comments: issue.comments.filter(
                (comment) => comment.id !== commentId || comment.ownerId !== ownerId,
              ),
            }
          : issue,
      ),
    )
    if (editingCommentId === commentId) setEditingCommentId(null)
  }

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await playerRef.current?.requestFullscreen()
    } catch {
      setError('전체 화면을 열 수 없습니다. 브라우저 설정을 확인해 주세요.')
    }
  }

  return (
    <div className="min-h-svh bg-white text-[#16181d]">
      {user ? (
        <NavigationHeader
          auth="signedIn"
          userName={user.nickname}
          email={user.email}
          onLogout={handleLogout}
          homeHref={listPath}
          onHomeClick={() => navigate(listPath)}
          links={SIGNED_IN_NAVIGATION_LINKS}
        />
      ) : (
        <NavigationHeader
          auth="guest"
          loginHref="/login"
          homeHref={listPath}
          onHomeClick={() => navigate(listPath)}
          links={[{ label: '내 팀', href: '/teams' }]}
        />
      )}

      <main className="mx-auto max-w-[1512px] px-5 py-[28px] lg:px-[60px]">
        <nav aria-label="현재 위치" className="mb-[12px] text-[12px] text-[#6b7280]">
          <Link to={listPath} className="hover:underline">
            {currentTeamName}
          </Link>{' '}
          / 프로젝트 작업
        </nav>
        <div className="mb-[26px] flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[28px] font-semibold lg:text-[32px]">
                {projectNameOverride ??
                  serverProject?.name ??
                  project?.name ??
                  video?.name.replace(/\.[^.]+$/, '') ??
                  '프로젝트 작업'}
              </h1>
              {video && !serverProject && (
                <span className="rounded-[6px] bg-[#eff5ff] px-3 py-1 text-[12px] font-medium text-[#2563eb]">
                  {serverBacked ? '프로젝트 작업' : '로컬 작업'}
                </span>
              )}
            </div>
            <p className="mt-1 text-[13px] text-[#6b7280]">영상 검토 작업</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={projectLoading || settingsSaving || (!project && !serverProject)}
              onClick={() => {
                setSettingsError('')
                setSettingsDraft(settingsValue)
                setSettingsOpen(true)
              }}
              className={`rounded-[7px] border border-[#e3e6eb] px-5 py-2.5 text-[14px] font-semibold hover:bg-[#f8fafc] ${commonStyles.focus}`}
            >
              프로젝트 설정
            </button>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={`rounded-[7px] border border-[#e3e6eb] px-5 py-2.5 text-[14px] font-semibold hover:bg-[#f8fafc] ${commonStyles.focus}`}
            >
              {video ? '영상 변경' : '영상 선택'}
            </button>
            <button
              type="button"
              disabled={!video}
              onClick={() => {
                setActiveTab('versions')
                revisionInputRef.current?.click()
              }}
              className={`rounded-[7px] bg-[#2563eb] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
            >
              수정본 선택
            </button>
          </div>
        </div>

        {settingsOpen && (
          <ProjectSettingsDialog
            open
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
          disabled={!video || revisionSaving}
          className="sr-only"
          aria-label="수정 영상 파일 선택"
          onChange={(event) => {
            selectRevision(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(300px,414px)]">
          <div className="min-w-0">
            {projectLoading && (
              <p
                role="status"
                className="mb-4 rounded-[8px] border border-[#e3e6eb] px-4 py-3 text-[14px] text-[#6b7280]"
              >
                프로젝트를 불러오는 중입니다.
              </p>
            )}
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
              className={`overflow-hidden rounded-[10px] bg-[#131923] text-white ${dragging ? 'ring-4 ring-[#2563eb]' : ''}`}
            >
              <div
                className={`relative flex w-full items-center justify-center ${video ? 'aspect-[949/473]' : 'aspect-[949/555]'}`}
              >
                {video ? (
                  <video
                    key={video.url}
                    ref={videoRef}
                    src={video.url}
                    playsInline
                    preload="metadata"
                    className="absolute inset-0 h-full w-full object-contain"
                    onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
                    onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                    onEnded={() => setPlaying(false)}
                    onError={() =>
                      setError(
                        '이 영상은 브라우저에서 재생할 수 없습니다. 다른 파일을 선택해 주세요.',
                      )
                    }
                  >
                    브라우저에서 영상을 재생할 수 없습니다.
                  </video>
                ) : (
                  <div className="flex flex-col items-center gap-3 px-6 text-center">
                    <img
                      src={uploadIcon}
                      alt=""
                      width="23"
                      height="23"
                      className="brightness-0 invert"
                    />
                    <p className="text-[18px] font-semibold">작업할 영상을 선택해 주세요</p>
                    <p className="text-[13px] text-[#aab3c1]">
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
                )}
              </div>
              {video && (
                <div className="flex h-[82px] flex-col justify-center gap-[12px] px-5">
                  <div className="relative flex h-[25px] items-end">
                    <input
                      type="range"
                      min={0}
                      max={duration || 1}
                      step="any"
                      value={currentTime}
                      disabled={!video || !duration}
                      onChange={(event) => seekTo(Number(event.target.value))}
                      aria-label="영상 재생 위치"
                      style={{
                        background: `linear-gradient(to right, #2563eb ${playedPercent}%, #566070 ${playedPercent}%)`,
                      }}
                      className={`h-[9px] w-full cursor-pointer appearance-none rounded-[2px] disabled:cursor-not-allowed [&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#2563eb] [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#2563eb] ${commonStyles.focus}`}
                    />
                    {Array.from(markerGroups.values()).map((group) => {
                      const selectedIndex = group.findIndex((issue) => issue.id === selectedIssueId)
                      const nextIssue = group[(selectedIndex + 1) % group.length]
                      const timecode = formatTime(group[0].time)
                      const markerPercent = (group[0].time / duration) * 100
                      const cardAlignment =
                        markerPercent < 45
                          ? 'left-[calc(50%-5px)] origin-bottom-left'
                          : markerPercent > 55
                            ? 'right-[calc(50%-5px)] origin-bottom-right'
                            : 'left-1/2 -translate-x-1/2 origin-bottom'
                      return (
                        <button
                          key={Math.floor(group[0].time)}
                          type="button"
                          onClick={() => selectIssue(nextIssue)}
                          aria-label={
                            group.length === 1
                              ? `${timecode} ${group[0].title} 이슈로 이동`
                              : `${timecode} 이슈 ${group.length}개, 누를 때마다 다음 이슈로 이동`
                          }
                          style={{
                            left: `calc(${markerPercent}% + ${6 - markerPercent * 0.12}px)`,
                          }}
                          className={`group absolute bottom-[7px] z-10 size-6 -translate-x-1/2 rounded-[4px] hover:z-20 focus-visible:z-20 ${commonStyles.focus}`}
                        >
                          <span
                            ref={(element) => {
                              if (!element) return
                              element.style.setProperty(
                                '--issue-scale-x',
                                String(10 / element.offsetWidth),
                              )
                              element.style.setProperty(
                                '--issue-scale-y',
                                String(10 / element.offsetHeight),
                              )
                            }}
                            aria-hidden="true"
                            className={`absolute bottom-[4px] max-h-[340px] w-[210px] max-w-[min(210px,calc(100vw-100px))] [scale:var(--issue-scale-x,0.05)_var(--issue-scale-y,0.1)] overflow-hidden rounded-[8px] border border-[#d1d5db] bg-white text-left text-[12px] leading-[1.5] transition-[scale,box-shadow] duration-[250ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] group-hover:[scale:1] group-hover:shadow-md group-focus-visible:[scale:1] group-focus-visible:shadow-md motion-reduce:transition-none ${cardAlignment}`}
                          >
                            <span className="block px-3 py-2 text-[#16181d] opacity-0 transition-opacity duration-100 group-hover:opacity-100 group-hover:delay-100 group-focus-visible:opacity-100 group-focus-visible:delay-100 motion-reduce:transition-none">
                              <span className="block font-semibold">
                                {timecode} 이슈{group.length > 1 ? ` ${group.length}개` : ''}
                              </span>
                              {group.slice(0, 3).map((issue, index) => (
                                <span key={issue.id} className="mt-1.5 block break-words">
                                  {group.length > 1 && (
                                    <span className="mr-1 font-semibold">{index + 1}.</span>
                                  )}
                                  {issue.title}
                                </span>
                              ))}
                              {group.length > 3 && (
                                <span className="mt-1.5 block text-[#6b7280]">
                                  외 {group.length - 3}개
                                </span>
                              )}
                            </span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  <div className="flex items-center justify-between text-[14px]">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        disabled={!video}
                        onClick={() => {
                          void togglePlayback()
                        }}
                        aria-label={playing ? '영상 일시정지' : '영상 재생'}
                        className={`text-[17px] disabled:opacity-40 ${commonStyles.focus}`}
                      >
                        {playing ? 'Ⅱ' : '▶'}
                      </button>
                      <span>
                        {formatTime(currentTime)} / {formatTime(duration)}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!video}
                      onClick={() => {
                        void toggleFullscreen()
                      }}
                      className={`text-[20px] disabled:opacity-40 ${commonStyles.focus}`}
                      aria-label="영상 전체 화면"
                    >
                      ⛶
                    </button>
                  </div>
                </div>
              )}
            </section>
            {error && (
              <p role="alert" className="mt-3 text-[13px] text-[#e64c50]">
                {error}
              </p>
            )}
            <div className="mt-3 text-[12px] text-[#6b7280]">
              <span className="min-w-0 truncate" title={video?.name}>
                {video?.name ?? '선택한 영상 없음'}
              </span>
            </div>

            {activeTab === 'issues' ? (
              <section className="mt-7">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e6eb] pb-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-[20px] font-semibold">선택한 장면</h2>
                    {selectedIssue && (
                      <span className="rounded-[6px] bg-[#eff5ff] px-3 py-1 text-[12px] font-medium text-[#2563eb]">
                        {formatTime(selectedIssue.time)}
                      </span>
                    )}
                  </div>
                  {selectedIssue && (
                    <span className="text-[12px] text-[#6b7280]">
                      {issues.findIndex((issue) => issue.id === selectedIssue.id) + 1} /{' '}
                      {issues.length}
                    </span>
                  )}
                </div>
                {video && (
                  <div className="space-y-4 border-b border-[#e3e6eb] py-5">
                    <h3 className="text-[21px] font-semibold">AI 검토 의견</h3>
                    <p className="text-[14px] text-[#6b7280]">
                      이 영상의 AI 검토 결과는 아직 연결되지 않았습니다.
                    </p>
                    <div className="flex flex-wrap gap-2 rounded-[8px] bg-[#f8fafc] px-4 py-3 text-[13px]">
                      <span className="font-semibold text-[#2563eb]">수정 제안</span>
                      <span className="text-[#6b7280]">검토 결과가 연결되면 표시됩니다.</span>
                    </div>
                    <p className="text-[12px] text-[#6b7280]">
                      AI 결과는 영상 심사 결과를 보장하지 않는 검토용 조언입니다.
                    </p>
                  </div>
                )}
                {selectedIssue ? (
                  <div className="space-y-5 py-5">
                    {editingIssueId === selectedIssue.id ? (
                      <form
                        className="space-y-3 rounded-[8px] border border-[#e3e6eb] p-4"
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
                          value={issueEditTitle}
                          maxLength={100}
                          onChange={(event) => {
                            setIssueEditTitle(event.target.value)
                            setIssueEditError('')
                          }}
                          aria-invalid={Boolean(issueEditError)}
                          className={`w-full rounded-[8px] border border-[#cad5e4] bg-white px-3 py-2.5 text-[14px] ${commonStyles.focus}`}
                        />
                        <div className="flex flex-wrap items-center gap-3 text-[13px]">
                          <span>표시 시점 {formatTime(issueEditTime)}</span>
                          <button
                            type="button"
                            onClick={() => {
                              videoRef.current?.pause()
                              setIssueEditTime(videoRef.current?.currentTime ?? currentTime)
                            }}
                            className={`text-[#2563eb] hover:underline ${commonStyles.focus}`}
                          >
                            현재 재생 위치로 변경
                          </button>
                        </div>
                        {issueEditError && (
                          <p role="alert" className="text-[12px] text-[#e64c50]">
                            {issueEditError}
                          </p>
                        )}
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingIssueId(null)}
                            className={`rounded-[8px] border border-[#e3e6eb] px-4 py-2 text-[13px] ${commonStyles.focus}`}
                          >
                            취소
                          </button>
                          <button
                            type="submit"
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
                          <p className="mt-2 text-[14px] text-[#6b7280]">
                            {selectedIssue.author}님이 {formatTime(selectedIssue.time)}에 남긴 검토
                            항목입니다.
                          </p>
                        </div>
                        {selectedIssue.ownerId === ownerId && (
                          <div className="flex shrink-0 gap-3 text-[12px]">
                            <button
                              type="button"
                              onClick={() => beginIssueEdit(selectedIssue)}
                              aria-label="선택한 이슈 수정"
                              className={`text-[#2563eb] hover:underline ${commonStyles.focus}`}
                            >
                              수정
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteIssue(selectedIssue)}
                              aria-label="선택한 이슈 삭제"
                              className={`text-[#6b7280] hover:text-[#e64c50] ${commonStyles.focus}`}
                            >
                              삭제
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="rounded-[8px] bg-[#f8fafc] p-4">
                      <h4 className="text-[14px] font-semibold">코멘트</h4>
                      {selectedIssue.comments.length ? (
                        <ul className="mt-3 space-y-3">
                          {selectedIssue.comments.map((comment) => (
                            <li
                              key={comment.id}
                              className="flex items-start justify-between gap-4 border-t border-[#e3e6eb] pt-3 text-[13px]"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-[#2563eb]">{comment.author}</p>
                                {editingCommentId === comment.id ? (
                                  <div className="mt-2 space-y-2">
                                    <label
                                      htmlFor={`${tabId}-comment-edit-${comment.id}`}
                                      className="sr-only"
                                    >
                                      코멘트 수정
                                    </label>
                                    <textarea
                                      id={`${tabId}-comment-edit-${comment.id}`}
                                      value={commentEditDraft}
                                      onChange={(event) => setCommentEditDraft(event.target.value)}
                                      rows={2}
                                      className={`w-full resize-y rounded-[8px] border border-[#cad5e4] bg-white p-2 text-[13px] ${commonStyles.focus}`}
                                    />
                                    <div className="flex justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() => setEditingCommentId(null)}
                                        className={`rounded-[8px] border border-[#e3e6eb] px-3 py-1.5 ${commonStyles.focus}`}
                                      >
                                        취소
                                      </button>
                                      <button
                                        type="button"
                                        disabled={!commentEditDraft.trim()}
                                        onClick={saveCommentEdit}
                                        className={`rounded-[8px] bg-[#2563eb] px-3 py-1.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
                                      >
                                        저장
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="mt-1 break-words whitespace-pre-wrap text-[#16181d]">
                                    {comment.text}
                                  </p>
                                )}
                              </div>
                              {comment.ownerId === ownerId && editingCommentId !== comment.id && (
                                <div className="flex shrink-0 gap-2 text-[12px]">
                                  <button
                                    type="button"
                                    onClick={() => beginCommentEdit(comment)}
                                    aria-label={`${comment.author}의 코멘트 수정`}
                                    className={`text-[#2563eb] hover:underline ${commonStyles.focus}`}
                                  >
                                    수정
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteComment(comment.id)}
                                    aria-label={`${comment.author}의 코멘트 삭제`}
                                    className={`text-[#6b7280] hover:text-[#e64c50] ${commonStyles.focus}`}
                                  >
                                    삭제
                                  </button>
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-[13px] text-[#6b7280]">아직 코멘트가 없습니다.</p>
                      )}
                      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                        <label htmlFor={`${tabId}-comment`} className="sr-only">
                          코멘트
                        </label>
                        <textarea
                          id={`${tabId}-comment`}
                          value={commentDraft}
                          onChange={(event) => setCommentDraft(event.target.value)}
                          placeholder="이 구간에 대한 의견을 남겨 주세요."
                          rows={2}
                          className={`min-w-0 flex-1 resize-y rounded-[8px] border border-[#cad5e4] bg-white p-3 text-[13px] ${commonStyles.focus}`}
                        />
                        <button
                          type="button"
                          disabled={!commentDraft.trim()}
                          onClick={addComment}
                          className={`self-end rounded-[8px] bg-[#2563eb] px-4 py-2.5 text-[13px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
                        >
                          코멘트 등록
                        </button>
                      </div>
                    </div>
                  </div>
                ) : video ? (
                  <div className="mt-5 flex min-h-[82px] items-center gap-4 rounded-[8px] bg-[#f8fafc] px-[18px] py-4 text-[13px]">
                    <span className="flex size-[33px] shrink-0 items-center justify-center rounded-full bg-[#2563eb] font-semibold text-white">
                      {author.slice(0, 1)}
                    </span>
                    <div>
                      <p className="font-semibold">팀 피드백</p>
                      <p className="mt-1 text-[#6b7280]">
                        {issues.length
                          ? '오른쪽 이슈나 타임라인 표시를 선택하면 코멘트를 확인할 수 있습니다.'
                          : '현재 영상 시점에 이슈를 추가하면 코멘트를 남길 수 있습니다.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="py-10 text-center text-[14px] text-[#6b7280]">
                    영상을 선택하면 해당 장면의 검토 내용을 확인할 수 있습니다.
                  </p>
                )}
                <p className="text-[12px] text-[#6b7280]">
                  이슈와 코멘트는 이 화면을 벗어나거나 새로고침하면 사라지며 팀원에게 공유되지
                  않습니다.
                </p>
              </section>
            ) : (
              <section className="mt-7 space-y-5">
                <div className="flex items-center justify-between border-b border-[#e3e6eb] pb-4">
                  <h2 className="text-[20px] font-semibold">현재 영상</h2>
                  {video && (
                    <span className="rounded-[6px] bg-[#eff5ff] px-3 py-1 text-[12px] text-[#2563eb]">
                      Version {String(currentVersion?.versionNumber ?? 1).padStart(2, '0')}
                    </span>
                  )}
                </div>
                {video ? (
                  <div className="grid grid-cols-2 gap-5 text-[13px] sm:grid-cols-4">
                    <div>
                      <p className="text-[#6b7280]">업로드 버전</p>
                      <p className="mt-2 font-medium">v{currentVersion?.versionNumber ?? 1}</p>
                    </div>
                    <div>
                      <p className="text-[#6b7280]">영상 길이</p>
                      <p className="mt-2 font-medium">{formatTime(duration)}</p>
                    </div>
                    <div>
                      <p className="text-[#6b7280]">검토 상태</p>
                      <p className="mt-2 font-medium">{serverBacked ? '현재 버전' : '로컬 작업'}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-[14px] text-[#6b7280]">
                    영상을 선택하면 버전 정보가 표시됩니다.
                  </p>
                )}
                <div className="rounded-[8px] bg-[#f8fafc] p-[18px] text-[13px]">
                  <p className="font-semibold">버전 반영 과정</p>
                  <p className="mt-3 text-[#6b7280]">
                    {serverBacked
                      ? '수정본 선택 → 새 버전 등록 → 현재 영상 변경'
                      : '수정본 선택 → 검토 요청 → 승인 후 버전 기록'}
                  </p>
                  <p className="mt-2 text-[12px] text-[#6b7280]">
                    {serverBacked
                      ? '수정본을 등록하면 이전 영상은 버전 기록에 남습니다.'
                      : '현재는 파일을 브라우저에서만 선택할 수 있습니다.'}
                  </p>
                </div>
              </section>
            )}
          </div>

          <aside className="min-w-0">
            <div
              role="tablist"
              aria-label="작업 정보"
              className="grid grid-cols-2 rounded-[8px] border border-[#e3e6eb]"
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
                className={`h-[52px] border-b-2 text-[15px] font-semibold ${activeTab === 'issues' ? 'border-[#2563eb] text-[#2563eb]' : 'border-transparent text-[#6b7280]'} ${commonStyles.focus}`}
              >
                이슈
              </button>
              <button
                id={`${tabId}-versions`}
                type="button"
                role="tab"
                aria-selected={activeTab === 'versions'}
                aria-controls={`${tabId}-panel`}
                tabIndex={activeTab === 'versions' ? 0 : -1}
                onClick={() => setActiveTab('versions')}
                className={`h-[52px] border-b-2 text-[15px] font-semibold ${activeTab === 'versions' ? 'border-[#2563eb] text-[#2563eb]' : 'border-transparent text-[#6b7280]'} ${commonStyles.focus}`}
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
                  <h2 className="text-[20px] font-semibold">검토할 구간</h2>
                  <p className="mt-1 text-[13px] text-[#6b7280]">
                    이슈를 확인하고 현재 시점에 의견을 남겨 보세요.
                  </p>
                  {video && <AIReviewCard status="unavailable" className="mt-5 w-full" />}
                  <button
                    type="button"
                    disabled={!video || !duration}
                    onClick={() => {
                      videoRef.current?.pause()
                      setIssueDraftTime(videoRef.current?.currentTime ?? currentTime)
                      setIssueFormOpen(true)
                      setIssueError('')
                    }}
                    className={`mt-5 w-full rounded-[8px] border border-[#e3e6eb] px-4 py-3 text-[13px] font-semibold text-[#2563eb] hover:border-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
                  >
                    현재 시점에 이슈 추가
                  </button>
                  {issueFormOpen && (
                    <form
                      className="mt-3 space-y-3 rounded-[9px] border border-[#e3e6eb] p-4"
                      onSubmit={(event) => {
                        event.preventDefault()
                        addIssue()
                      }}
                    >
                      <label
                        htmlFor={`${tabId}-issue-title`}
                        className="block text-[13px] font-semibold"
                      >
                        {formatTime(issueDraftTime ?? currentTime)} 이슈 제목
                      </label>
                      <input
                        id={`${tabId}-issue-title`}
                        value={issueTitle}
                        onChange={(event) => {
                          setIssueTitle(event.target.value)
                          setIssueError('')
                        }}
                        maxLength={100}
                        placeholder="예: 자막 확인"
                        aria-invalid={Boolean(issueError)}
                        className={`w-full rounded-[8px] border border-[#cad5e4] px-3 py-2.5 text-[13px] ${commonStyles.focus}`}
                      />
                      {issueError && (
                        <p role="alert" className="text-[12px] text-[#e64c50]">
                          {issueError}
                        </p>
                      )}
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setIssueFormOpen(false)
                            setIssueDraftTime(null)
                            setIssueTitle('')
                            setIssueError('')
                          }}
                          className={`rounded-[8px] border border-[#e3e6eb] px-3 py-2 text-[13px] ${commonStyles.focus}`}
                        >
                          취소
                        </button>
                        <button
                          type="submit"
                          className={`rounded-[8px] bg-[#2563eb] px-3 py-2 text-[13px] font-semibold text-white ${commonStyles.focus}`}
                        >
                          추가
                        </button>
                      </div>
                    </form>
                  )}
                  {issues.length ? (
                    <div className="mt-4 space-y-2">
                      {issues.map((issue) => (
                        <div key={issue.id} className="group/issue relative">
                          <SceneRow
                            timecode={formatTime(issue.time)}
                            duration="시점"
                            title={`${issue.author} · ${issue.title}`}
                            description={
                              issue.comments.length
                                ? `코멘트 ${issue.comments.length}개`
                                : '코멘트를 남겨 주세요.'
                            }
                            onSelect={() => selectIssue(issue)}
                            className={`w-full pr-[82px] ${selectedIssueId === issue.id ? 'border-[#2563eb] bg-[#eff5ff]' : ''}`}
                          />
                          {issue.ownerId === ownerId && (
                            <div className="pointer-events-none absolute top-2.5 right-3 flex gap-2 rounded-[6px] bg-white/95 px-1.5 py-1 text-[11px] opacity-0 transition-opacity duration-150 group-hover/issue:pointer-events-auto group-hover/issue:opacity-100 group-has-[:focus-visible]/issue:pointer-events-auto group-has-[:focus-visible]/issue:opacity-100 motion-reduce:transition-none">
                              <button
                                type="button"
                                onClick={() => {
                                  selectIssue(issue)
                                  beginIssueEdit(issue)
                                }}
                                aria-label={`${formatTime(issue.time)} ${issue.title} 이슈 수정`}
                                className={`text-[#2563eb] hover:underline ${commonStyles.focus}`}
                              >
                                수정
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteIssue(issue)}
                                aria-label={`${formatTime(issue.time)} ${issue.title} 이슈 삭제`}
                                className={`text-[#6b7280] hover:text-[#e64c50] ${commonStyles.focus}`}
                              >
                                삭제
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 rounded-[9px] border border-[#e3e6eb] px-4 py-8 text-center text-[13px] text-[#6b7280]">
                      아직 등록된 이슈가 없습니다.
                    </p>
                  )}
                </>
              ) : (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-[18px] font-semibold">영상 버전</h2>
                    <p className="mt-1 text-[12px] text-[#6b7280]">
                      {serverBacked
                        ? '새 버전을 등록하면 현재 영상으로 지정됩니다.'
                        : '기존 영상은 수정본 검토가 끝날 때까지 유지됩니다.'}
                    </p>
                  </div>
                  {reviewReady && revisionFile && !serverBacked && (
                    <div className="rounded-[10px] border border-[#eadcc2] bg-[#fffcf7] p-4 text-[13px]">
                      <p className="font-semibold">변경 제안 준비됨</p>
                      <p className="mt-2 break-all text-[#6b7280]">{revisionFile.name}</p>
                      <p className="mt-2 text-[#986920]">
                        현재 브라우저에만 보관됩니다. 서버 검토 요청은 아직 연결되지 않았습니다.
                      </p>
                    </div>
                  )}
                  {video ? (
                    <VersionRow
                      title={
                        serverBacked && !video.shared
                          ? '선택한 영상'
                          : `Version ${String(versions.find((item) => item.isCurrent)?.versionNumber ?? 1).padStart(2, '0')}`
                      }
                      detail={video.name}
                      isCurrent={!serverBacked || Boolean(video.shared)}
                      onSelect={() =>
                        videoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                      }
                      className="w-full"
                    />
                  ) : (
                    <p className="rounded-[9px] border border-[#e3e6eb] px-4 py-8 text-center text-[13px] text-[#6b7280]">
                      기존 영상을 먼저 선택해 주세요.
                    </p>
                  )}
                  {versions
                    .filter((item) => !item.isCurrent)
                    .map((version) => (
                      <div
                        key={version.id}
                        className="flex min-h-[72px] items-center rounded-[9px] border border-[#e3e6eb] px-4"
                      >
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold">
                            Version {String(version.versionNumber).padStart(2, '0')}
                          </p>
                          <p
                            className="truncate text-[12px] text-[#6b7280]"
                            title={version.fileName}
                          >
                            {version.fileName}
                          </p>
                        </div>
                      </div>
                    ))}
                  <section className="space-y-2 border-t border-[#e3e6eb] pt-5">
                    <h3 className="text-[18px] font-semibold">수정 영상 파일</h3>
                    <p className="text-[12px] text-[#6b7280]">
                      {serverBacked
                        ? '등록하면 새 영상이 바로 현재 버전이 됩니다.'
                        : '검토받을 새 영상 파일을 등록하세요.'}
                    </p>
                    <div
                      onDragOver={(event) => {
                        event.preventDefault()
                        if (video && !revisionSaving) setRevisionDragging(true)
                      }}
                      onDragLeave={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget as Node))
                          setRevisionDragging(false)
                      }}
                      onDrop={(event) => {
                        event.preventDefault()
                        setRevisionDragging(false)
                        if (!revisionSaving) selectRevision(event.dataTransfer.files[0])
                      }}
                      className={`rounded-[10px] border border-[#e3e6eb] bg-white p-4 ${revisionDragging ? 'ring-2 ring-[#2563eb]' : ''}`}
                    >
                      <button
                        type="button"
                        disabled={!video || revisionSaving}
                        onClick={() => revisionInputRef.current?.click()}
                        className={`flex h-[140px] w-full flex-col items-center justify-center gap-2 rounded-[8px] border border-[#cad5e4] bg-[#f8fafc] px-3 text-center hover:border-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
                      >
                        <img src={uploadIcon} alt="" width="23" height="23" />
                        <span className="text-[14px] font-medium">
                          {revisionFile?.name ?? '수정된 영상 업로드'}
                        </span>
                        <span className="text-[12px] text-[#6b7280]">
                          영상 파일을 끌어놓거나 선택하세요.
                        </span>
                      </button>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[12px] text-[#6b7280]">MP4 파일</span>
                        <button
                          type="button"
                          disabled={!video || revisionSaving}
                          onClick={() => revisionInputRef.current?.click()}
                          className={`rounded-[8px] bg-[#2563eb] px-4 py-2.5 text-[14px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
                        >
                          파일 선택
                        </button>
                      </div>
                    </div>
                    {revisionError && (
                      <p role="alert" className="text-[12px] text-[#e64c50]">
                        {revisionError}
                      </p>
                    )}
                    {revisionFile && (
                      <button
                        type="button"
                        disabled={!video || reviewReady || revisionSaving}
                        onClick={() => {
                          if (serverBacked) void registerRevision()
                          else setReviewReady(true)
                        }}
                        className={`w-full rounded-[8px] border border-[#2563eb] px-4 py-3 text-[14px] font-semibold text-[#2563eb] disabled:cursor-not-allowed disabled:opacity-60 ${commonStyles.focus}`}
                      >
                        {revisionSaving
                          ? '새 버전 등록 중'
                          : serverBacked
                            ? '새 버전 등록'
                            : reviewReady
                              ? '검토 요청 준비됨'
                              : '수정본 검토 요청 준비'}
                      </button>
                    )}
                  </section>
                  <section className="space-y-2 border-t border-[#e3e6eb] pt-5">
                    <h3 className="text-[18px] font-semibold">썸네일</h3>
                    <p className="text-[12px] text-[#6b7280]">
                      프로젝트에 표시할 썸네일 이미지를 등록합니다.
                    </p>
                    <ThumbnailDropzone
                      onFileSelect={saveThumbnail}
                      imageUrl={thumbnailUrl ?? settingsValue.imageUrl}
                      disabled={thumbnailSaving}
                      className="w-full"
                    />
                    {thumbnailSaving && <p role="status">썸네일 저장 중입니다.</p>}
                    {thumbnailError && (
                      <p role="alert" className="text-[#e64c50]">
                        {thumbnailError}
                      </p>
                    )}
                  </section>
                </div>
              )}
            </div>
            {activeTab === 'issues' && (
              <section className="mt-8 border-t border-[#e3e6eb] pt-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[17px] font-semibold">수정 체크리스트</h2>
                  <span className="text-[12px] text-[#6b7280]">
                    {checks.filter((item) => item.checked).length} / {checks.length}
                  </span>
                </div>
                <div className="mt-4 space-y-4">
                  {checks.map((item) => (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-center gap-3 text-[13px]"
                    >
                      <input
                        type="checkbox"
                        checked={item.checked}
                        disabled={checklistSaving || (serverBacked && !currentVersionId)}
                        onChange={() => void toggleCheck(item.id)}
                        className="size-4 accent-[#2563eb]"
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
                {checklistSaving && <p role="status">체크리스트 저장 중입니다.</p>}
                {checklistError && (
                  <p role="alert" className="mt-3 text-[12px] text-[#e64c50]">
                    {checklistError}
                  </p>
                )}
              </section>
            )}
          </aside>
        </div>
      </main>
    </div>
  )
}
