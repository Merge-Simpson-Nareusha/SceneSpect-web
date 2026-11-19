export const projectStatusLabels = {
  inProgress: '진행 중',
  paused: '중지됨',
  completed: '완료됨',
} as const

export type ProjectStatus = keyof typeof projectStatusLabels

export const projectStatuses: ProjectStatus[] = ['inProgress', 'paused', 'completed']
