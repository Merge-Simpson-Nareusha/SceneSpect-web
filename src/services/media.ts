import { apiRequest } from './api'

export function uploadImage(file: File) {
  const body = new FormData()
  body.append('file', file)
  return apiRequest<{ url: string }>('/api/v1/media/images', { method: 'POST', body })
}
