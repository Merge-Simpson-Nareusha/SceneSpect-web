import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer, runnerImport } from 'vite'
import type { ApiTeamMember } from '../src/services/teams.ts'

const { module: projects } = await runnerImport<typeof import('../src/services/projects.ts')>(
  '/src/services/projects.ts',
  { configFile: false, envDir: false },
)

test('생성 권한을 확인하기 전이나 확인할 수 없을 때는 새 프로젝트를 열 수 없다', async (t) => {
  const vite = await createServer({
    configFile: false,
    envDir: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
    oxc: { jsx: { runtime: 'automatic' } },
  })
  t.after(() => vite.close())
  const { ProjectListView } = await vite.ssrLoadModule('/src/pages/ProjectListPage.tsx')
  const member: ApiTeamMember = {
    userId: 'me',
    nickname: '팀원',
    role: 'MEMBER',
    canCreateProjects: false,
    joinedAt: '',
    warningCount: 0,
  }
  for (const [profile, disabled, hint] of [
    [undefined, true, '권한을 확인하고'],
    [null, true, '권한을 확인하지 못했습니다'],
    [member, true, '수정허용'],
    [{ ...member, canCreateProjects: true }, false, ''],
    [{ ...member, role: 'LEADER' }, false, ''],
    [{ ...member, role: 'DEPUTY' }, false, ''],
  ] as const) {
    const html = renderToStaticMarkup(
      createElement(ProjectListView, {
        teamId: 'team',
        teamName: '테스트 팀',
        projects: [],
        creationMember: profile,
        onOpenProject: () => {},
        onRecheckPermission: () => {},
      }),
    )
    const button = html.match(/<button[^>]*>(?:(?!<button)[\s\S])*?새 프로젝트<\/button>/)?.[0]
    assert.ok(button)
    assert.equal(button.includes('disabled=""'), disabled)
    assert.equal(html.includes('권한 다시 확인'), disabled && profile !== undefined)
    if (hint) assert.ok(html.includes(hint))
  }
})

test('수정본과 썸네일은 전송 직전 대상 프로젝트의 최신 편집 권한을 확인한다', async (t) => {
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: { getItem: () => null },
  })
  t.after(() => {
    if (storage) Object.defineProperty(globalThis, 'sessionStorage', storage)
    else Reflect.deleteProperty(globalThis, 'sessionStorage')
  })

  let project: { id: string; accessLevel?: string } = { id: 'p', accessLevel: 'EDITOR' }
  const calls: string[] = []
  t.mock.method(globalThis, 'fetch', async (path: string, options: RequestInit) => {
    if (path.endsWith('/refresh')) return Response.json({ accessToken: 'test' })
    calls.push(path)
    assert.equal(options.cache, 'no-store')
    return Response.json({ project })
  })
  const controller = new AbortController()
  const check = () => projects.checkProjectUploadPermission('p', controller.signal)
  await check()
  project = { id: 'p', accessLevel: 'VIEWER' }
  await assert.rejects(check, /편집 권한/)
  project = { id: 'p' }
  await assert.rejects(check, /편집 권한/)
  project = { id: 'other', accessLevel: 'MANAGER' }
  await assert.rejects(check, /편집 권한/)
  project = { id: 'p', accessLevel: 'MANAGER' }
  await check()
  controller.abort()
  await assert.rejects(check, { name: 'AbortError' })
  assert.deepEqual(calls, Array(5).fill('/api/v1/projects/p'))
})
