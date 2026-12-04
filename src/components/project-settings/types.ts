import type { ProjectStatus } from '../project/projectStatuses'

export type ProjectSettingsValue = {
  name: string
  description: string
  status: ProjectStatus
  imageUrl?: string
}

export type ProjectApprovalRequest = {
  id: string
  title: string
  description: string
  statusLabel: string
}
