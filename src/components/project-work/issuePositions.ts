import type { CommentPosition } from '../../services/projectIssues'

type Size = { width: number; height: number }
type VideoRect = Size & { left: number; top: number }
type PositionSelection = { time: number; position: CommentPosition }

type PositionPicker = { selection: PositionSelection | null } | null
type PositionPickerAction =
  { type: 'start' } | { type: 'select'; selection: PositionSelection } | { type: 'cancel' }

export function isCommentPosition(value: unknown): value is CommentPosition {
  if (!value || typeof value !== 'object' || !('x' in value) || !('y' in value)) return false
  return [value.x, value.y].every(
    (axis) => typeof axis === 'number' && Number.isFinite(axis) && axis >= 0 && axis <= 1,
  )
}

export function getContainedVideoRect(viewport: Size, video: Size): VideoRect | null {
  if (
    ![viewport.width, viewport.height, video.width, video.height].every(
      (dimension) => Number.isFinite(dimension) && dimension > 0,
    )
  )
    return null

  const scale = Math.min(viewport.width / video.width, viewport.height / video.height)
  const width = video.width * scale
  const height = video.height * scale
  return { left: (viewport.width - width) / 2, top: (viewport.height - height) / 2, width, height }
}

export function normalizeVideoPosition(point: CommentPosition, rect: VideoRect) {
  const position = { x: (point.x - rect.left) / rect.width, y: (point.y - rect.top) / rect.height }
  return isCommentPosition(position) ? position : null
}

export function positionPickerReducer(
  picker: PositionPicker,
  action: PositionPickerAction,
): PositionPicker {
  switch (action.type) {
    case 'start':
      return picker ?? { selection: null }
    case 'select': {
      const { time, position } = action.selection
      if (!picker || !Number.isFinite(time) || time < 0 || !isCommentPosition(position))
        return picker
      return { selection: action.selection }
    }
    case 'cancel':
      return null
  }
}

// Playback time updates are typically spaced by up to 250 ms.
export function isCommentAtTime(time: number, currentTime: number) {
  return Math.abs(time - currentTime) <= 0.25
}

export function groupNearbyComments<T extends { position: CommentPosition }>(
  comments: T[],
  video: Size,
) {
  const groups: T[][] = []
  for (const comment of comments) {
    const group = groups.find(
      ([anchor]) =>
        Math.hypot(
          (anchor.position.x - comment.position.x) * video.width,
          (anchor.position.y - comment.position.y) * video.height,
        ) < 28,
    )
    if (group) group.push(comment)
    else groups.push([comment])
  }
  return groups
}
