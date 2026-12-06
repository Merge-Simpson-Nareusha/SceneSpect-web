import { useEffect, useEffectEvent, useRef, useState } from 'react'
import sendIcon from '../../assets/icons/project/work-arrow.svg'
import { getApiErrorMessage } from '../../services/api'
import {
  createIssueComment,
  deleteIssueComment,
  getIssueComments,
  updateIssueComment,
  type ApiIssueComment,
} from '../../services/projectIssues'
import { commonStyles } from '../common/styles'
import ReviewActions from './ReviewActions'
import ReviewAvatar from './ReviewAvatar'

type IssueCommentThreadProps = {
  projectId?: string
  issueId: string
  ownerId: string
  author: string
  initialComments?: ApiIssueComment[]
  avatarFor: (userId: string) => string | undefined
  disabled: boolean
  onCommentsChange: (comments: ApiIssueComment[]) => void
}

const timestampFormat = new Intl.DateTimeFormat('ko-KR', {
  dateStyle: 'short',
  timeStyle: 'short',
})

export default function IssueCommentThread({
  projectId,
  issueId,
  ownerId,
  author,
  initialComments,
  avatarFor,
  disabled,
  onCommentsChange,
}: IssueCommentThreadProps) {
  const [comments, setComments] = useState<ApiIssueComment[] | null>(
    projectId ? null : (initialComments ?? []),
  )
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [draft, setDraft] = useState('')
  const [edit, setEdit] = useState<{ id: string; body: string } | null>(null)
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const saveInProgress = useRef(false)
  const reportLoadedComments = useEffectEvent(onCommentsChange)

  useEffect(() => {
    if (!projectId) return
    const controller = new AbortController()
    getIssueComments(projectId, issueId, controller.signal)
      .then(({ comments }) => {
        if (controller.signal.aborted) return
        setComments(comments)
        reportLoadedComments(comments)
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(getApiErrorMessage(reason, '댓글을 불러오지 못했습니다.'))
        }
      })
    return () => controller.abort()
  }, [projectId, issueId, loadAttempt])

  const save = async (
    update: (current: ApiIssueComment[]) => Promise<ApiIssueComment[]>,
    onSuccess: () => void,
    errorMessage: string,
  ) => {
    if (disabled || saveInProgress.current || !comments) return
    saveInProgress.current = true
    setSaving(true)
    setSaveError('')
    try {
      const updated = await update(comments)
      setComments(updated)
      onCommentsChange(updated)
      onSuccess()
    } catch (reason) {
      setSaveError(getApiErrorMessage(reason, errorMessage))
    } finally {
      saveInProgress.current = false
      setSaving(false)
    }
  }

  const addComment = () => {
    const body = draft.trim()
    if (!body) return
    void save(
      async (current) => {
        const comment = projectId
          ? (await createIssueComment(projectId, issueId, body)).comment
          : {
              id: crypto.randomUUID(),
              body,
              authorNickname: author,
              createdBy: ownerId,
              createdAt: new Date().toISOString(),
            }
        return [...current, comment]
      },
      () => setDraft(''),
      '댓글을 등록하지 못했습니다.',
    )
  }

  const updateComment = (comment: ApiIssueComment) => {
    const body = edit?.id === comment.id ? edit.body.trim() : ''
    if (!body || comment.createdBy !== ownerId) return
    void save(
      async (current) => {
        const updated = projectId
          ? (await updateIssueComment(projectId, issueId, comment.id, body)).comment
          : { ...comment, body }
        return current.map((item) => (item.id === comment.id ? updated : item))
      },
      () => setEdit(null),
      '댓글을 수정하지 못했습니다.',
    )
  }

  const removeComment = (comment: ApiIssueComment) => {
    if (comment.createdBy !== ownerId) return
    void save(
      async (current) => {
        if (projectId) await deleteIssueComment(projectId, issueId, comment.id)
        return current.filter((item) => item.id !== comment.id)
      },
      () => {
        if (edit?.id === comment.id) setEdit(null)
      },
      '댓글을 삭제하지 못했습니다.',
    )
  }

  return (
    <div className="min-w-0 space-y-4">
      {loadError ? (
        <div className="text-[13px]">
          <p role="alert" className="text-[var(--theme-danger,#c33740)]">
            {loadError}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoadError('')
              setLoadAttempt((attempt) => attempt + 1)
            }}
            className={`mt-1 text-[var(--theme-link,#2563eb)] underline ${commonStyles.focus}`}
          >
            다시 불러오기
          </button>
        </div>
      ) : !comments ? (
        <p role="status" className="text-[13px] text-[var(--theme-muted,#6b7280)]">
          댓글을 불러오는 중입니다.
        </p>
      ) : (
        comments.length > 0 && (
          <ul className="space-y-4">
            {comments.map((comment) => {
              const isEditing = edit?.id === comment.id
              const createdAt = new Date(comment.createdAt)
              return (
                <li key={comment.id} className="relative flex min-w-0 items-start gap-2">
                  <ReviewAvatar src={avatarFor(comment.createdBy)} size="comment" />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`flex min-h-6 flex-wrap items-baseline gap-x-2 ${comment.createdBy === ownerId && !isEditing ? 'pr-8' : ''}`}
                    >
                      <span className="text-[13px] font-medium break-words text-[var(--theme-text,#16181d)]">
                        {comment.authorNickname}
                      </span>
                      {Number.isFinite(createdAt.getTime()) && (
                        <time dateTime={comment.createdAt} className="text-[12px] text-[var(--theme-muted,#6b7280)]">
                          {timestampFormat.format(createdAt)}
                        </time>
                      )}
                    </div>
                    {isEditing ? (
                      <form
                        onSubmit={(event) => {
                          event.preventDefault()
                          updateComment(comment)
                        }}
                        className="mt-1 space-y-2"
                      >
                        <textarea
                          value={edit.body}
                          aria-label="댓글 수정"
                          onChange={(event) =>
                            setEdit({ id: comment.id, body: event.target.value })
                          }
                          maxLength={4000}
                          rows={1}
                          disabled={disabled || saving}
                          className={`[field-sizing:content] w-full resize-none rounded-[8px] bg-[var(--theme-raised,#f0f2f5)] p-2 text-[14px] ${commonStyles.focus}`}
                        />
                        <div className="flex justify-end gap-3 text-[12px]">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => setEdit(null)}
                            className={`text-[var(--theme-muted,#6b7280)] ${commonStyles.focus}`}
                          >
                            취소
                          </button>
                          <button
                            type="submit"
                            disabled={disabled || saving || !edit.body.trim()}
                            className={`font-semibold text-[var(--theme-link,#2563eb)] disabled:opacity-50 ${commonStyles.focus}`}
                          >
                            저장
                          </button>
                        </div>
                      </form>
                    ) : (
                      <p className="text-[14px] leading-relaxed break-words whitespace-pre-wrap text-[var(--theme-text,#16181d)]">
                        {comment.body}
                      </p>
                    )}
                  </div>
                  {comment.createdBy === ownerId && !isEditing && (
                    <ReviewActions
                      label={`${comment.authorNickname}의 댓글 더보기`}
                      className="absolute top-0 right-0"
                      disabled={disabled || saving}
                      onEdit={() => {
                        setSaveError('')
                        setEdit({ id: comment.id, body: comment.body })
                      }}
                      onDelete={() => removeComment(comment)}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        )
      )}
      {saveError && (
        <p role="alert" className="text-[13px] text-[var(--theme-danger,#c33740)]">
          {saveError}
        </p>
      )}
      <form
        className="flex items-end gap-1 rounded-[10px] bg-[var(--theme-raised,#f0f2f5)] p-1.5"
        onSubmit={(event) => {
          event.preventDefault()
          addComment()
        }}
      >
        <textarea
          aria-label="댓글 남기기"
          placeholder="댓글 남기기..."
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={4000}
          rows={1}
          disabled={disabled || saving}
          className={`[field-sizing:content] min-w-0 flex-1 resize-none rounded-[6px] px-2 py-1 text-[14px] ${commonStyles.focus}`}
        />
        <button
          type="submit"
          aria-label="댓글 전송"
          disabled={disabled || saving || !comments || !draft.trim()}
          className={`flex size-[30px] shrink-0 items-center justify-center rounded-[8px] bg-[#2563eb] disabled:cursor-not-allowed disabled:bg-[var(--theme-disabled,#c4cad4)] ${commonStyles.focus}`}
        >
          <img src={sendIcon} alt="" className="size-[14px] rotate-90" />
        </button>
      </form>
    </div>
  )
}
