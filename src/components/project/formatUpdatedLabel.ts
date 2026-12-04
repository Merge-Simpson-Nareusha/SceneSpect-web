export function formatUpdatedLabel(updatedAt: string) {
  const updatedTime = Date.parse(updatedAt)
  if (!Number.isFinite(updatedTime)) return '수정일 정보 없음'
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - updatedTime) / 60_000))
  if (elapsedMinutes < 1) return '방금 수정됨'
  if (elapsedMinutes < 60) return `${elapsedMinutes}분 전 수정됨`
  const elapsedHours = Math.floor(elapsedMinutes / 60)
  if (elapsedHours < 24) return `${elapsedHours}시간 전 수정됨`
  const elapsedDays = Math.floor(elapsedHours / 24)
  if (elapsedDays < 30) return `${elapsedDays}일 전 수정됨`
  return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium' }).format(updatedTime)
}
