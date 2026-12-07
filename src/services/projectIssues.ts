import { apiRequest } from './api'

export type CommentPosition = { x: number; y: number }

export type ApiProjectIssue = {
  id: string
  title: string
  description: string
  startMs: number | null
  endMs: number | null
  position: CommentPosition | null
  authorNickname: string
  createdBy: string
  commentCount: number
}

export type ApiIssueComment = {
  id: string
  body: string
  authorNickname: string
  createdBy: string
  createdAt: string
}

type IssueInput = {
  title: string
  startMs?: number
  endMs?: number | null
  position?: CommentPosition | null
}

const projectPath = (projectId: string) => `/api/v1/projects/${encodeURIComponent(projectId)}`
const versionIssuesPath = (projectId: string, versionId: string) =>
  `${projectPath(projectId)}/versions/${encodeURIComponent(versionId)}/issues`
const issuePath = (projectId: string, issueId: string) =>
  `${projectPath(projectId)}/issues/${encodeURIComponent(issueId)}`
const commentsPath = (projectId: string, issueId: string) =>
  `${issuePath(projectId, issueId)}/comments`
const commentPath = (projectId: string, issueId: string, commentId: string) =>
  `${commentsPath(projectId, issueId)}/${encodeURIComponent(commentId)}`

export function getVersionIssues(projectId: string, versionId: string, signal: AbortSignal) {
  return apiRequest<{ issues: ApiProjectIssue[] }>(versionIssuesPath(projectId, versionId), {
    cache: 'no-store',
    signal,
  })
}

export function createVersionIssue(projectId: string, versionId: string, body: IssueInput) {
  return apiRequest<{ issue: ApiProjectIssue }>(versionIssuesPath(projectId, versionId), {
    method: 'POST',
    body,
  })
}

export function updateProjectIssue(projectId: string, issueId: string, body: IssueInput) {
  return apiRequest<{ issue: ApiProjectIssue }>(issuePath(projectId, issueId), {
    method: 'PATCH',
    body,
  })
}

export function deleteProjectIssue(projectId: string, issueId: string) {
  return apiRequest<void>(issuePath(projectId, issueId), { method: 'DELETE' })
}

export function getIssueComments(projectId: string, issueId: string, signal: AbortSignal) {
  return apiRequest<{ comments: ApiIssueComment[] }>(commentsPath(projectId, issueId), { signal })
}

export function createIssueComment(projectId: string, issueId: string, body: string) {
  return apiRequest<{ comment: ApiIssueComment }>(commentsPath(projectId, issueId), {
    method: 'POST',
    body: { body },
  })
}

export function updateIssueComment(
  projectId: string,
  issueId: string,
  commentId: string,
  body: string,
) {
  return apiRequest<{ comment: ApiIssueComment }>(commentPath(projectId, issueId, commentId), {
    method: 'PATCH',
    body: { body },
  })
}

export function deleteIssueComment(projectId: string, issueId: string, commentId: string) {
  return apiRequest<void>(commentPath(projectId, issueId, commentId), { method: 'DELETE' })
}
