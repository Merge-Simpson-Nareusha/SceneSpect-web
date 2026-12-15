import assert from 'node:assert/strict'
import test from 'node:test'
import { runnerImport } from 'vite'
import type { ApiTeamMember } from '../src/services/teams.ts'
import type { ProjectCreateInput } from '../src/services/projectCreation.ts'

const { module: service } = await runnerImport<typeof import('../src/services/projectCreation.ts')>(
  '/src/services/projectCreation.ts',
  { configFile: false, envDir: false },
)

const input: ProjectCreateInput = {
  name: '권한 확인',
  description: '',
  video: new File(['video'], 'test.mp4'),
  thumbnail: new File(['image'], 'cover.png'),
  visibility: 'team',
  selectedMemberIds: [],
}

function member(role: ApiTeamMember['role'], canCreateProjects: boolean): ApiTeamMember {
  return { userId: 'me', role, canCreateProjects, nickname: '팀원', warningCount: 0, joinedAt: '' }
}

test('팀장과 부팀장은 공개 범위를 선택할 수 있고 수정허용 멤버는 팀 전체만 가능하다', () => {
  for (const role of ['LEADER', 'DEPUTY', 'MEMBER'] as const) {
    const profile = member(role, true)
    assert.equal(service.canCreateProject(profile, 'team'), true)
    assert.equal(service.canCreateProject(profile, 'members'), role !== 'MEMBER')
  }
})

// 서버에 실제 요청을 보내지 않고 권한 조회부터 분할 업로드와 등록까지 실행합니다.
test('생성 권한 확인과 영상 재사용', async (t) => {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  const browser = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: { getItem: () => null, setItem: () => {} },
  })
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: Object.assign(new EventTarget(), { location: { origin: 'http://localhost' } }),
  })
  t.after(() => {
    if (storage) Object.defineProperty(globalThis, 'sessionStorage', storage)
    else Reflect.deleteProperty(globalThis, 'sessionStorage')
    if (browser) Object.defineProperty(globalThis, 'window', browser)
    else Reflect.deleteProperty(globalThis, 'window')
  })

  let current: ApiTeamMember | null = null
  let rejectRegistration = true
  const media: string[] = []
  const uploadTargets: unknown[] = []
  const registrations: string[] = []
  t.mock.method(console, 'error', () => {})
  t.mock.method(globalThis, 'fetch', async (path: string, options: RequestInit) => {
    if (path.endsWith('/refresh')) return Response.json({ accessToken: 'test' })
    if (path.endsWith('/me')) return Response.json({ user: { id: 'me' } })
    if (path.endsWith('/members')) {
      const other = { ...member('LEADER', true), userId: 'other' }
      return Response.json({ members: current ? [other, current] : [other] })
    }
    if (path.includes('/media/')) media.push(path.split('/').pop()!)
    if (path.endsWith('/uploads')) {
      uploadTargets.push(JSON.parse(String(options.body)))
      return Response.json({
        uploadId: 'upload',
        chunkSizeBytes: 16,
        missingChunks: [0],
        expiresAt: new Date(Date.now() + 60000).toISOString(),
      })
    }
    if (path.endsWith('/chunks/0')) return new Response(null, { status: 204 })
    if (path.endsWith('/complete')) return Response.json({ url: '/media/test.mp4' })
    if (path.endsWith('/images')) return Response.json({ url: '/media/cover.png' })
    if (path.endsWith('/projects') && options.method === 'POST') {
      registrations.push(JSON.parse(String(options.body)).videoUrl)
      if (rejectRegistration) return Response.json({}, { status: 403 })
      return Response.json({ project: { id: 'new-project' } })
    }
    throw new Error('예상하지 못한 API 요청')
  })

  const latest = () => service.getProjectCreations()[0]
  const settle = () =>
    new Promise<void>((resolve) => {
      const unsubscribe = service.subscribeProjectCreations(() => {
        if (latest().stage === 'failed' || latest().stage === 'complete') {
          unsubscribe()
          resolve()
        }
      })
    })
  service.startProjectCreation('team', input)
  assert.equal(latest().stage, 'checking')
  await settle()
  assert.equal(latest().stage, 'failed')
  assert.match(latest().error ?? '', /팀원 정보/)
  assert.deepEqual(media, [])

  const { id } = latest()
  current = member('MEMBER', false)
  service.retryProjectCreation(id)
  await settle()
  assert.match(latest().error ?? '', /수정허용/)
  assert.deepEqual(media, [])
  assert.deepEqual(registrations, [])

  current = member('MEMBER', true)
  service.retryProjectCreation(id)
  await settle()
  assert.match(latest().error ?? '', /새로고침 없이/)
  assert.deepEqual(media, ['uploads', '0', 'complete', 'images'])
  assert.deepEqual(registrations, ['/media/test.mp4'])

  current = member('MEMBER', false)
  service.retryProjectCreation(id)
  await settle()
  assert.match(latest().error ?? '', /수정허용/)
  assert.equal(registrations.length, 1)

  current = member('MEMBER', true)
  rejectRegistration = false
  service.retryProjectCreation(id)
  await settle()
  assert.equal(latest().stage, 'complete')
  assert.deepEqual(uploadTargets, [{ teamId: 'team', fileName: 'test.mp4', sizeBytes: 5 }])
  assert.deepEqual(media, ['uploads', '0', 'complete', 'images'])
  assert.deepEqual(registrations, ['/media/test.mp4', '/media/test.mp4'])
  service.forgetCompletedProjectCreation(id)
})
