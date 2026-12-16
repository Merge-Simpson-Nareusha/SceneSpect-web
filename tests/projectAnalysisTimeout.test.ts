import assert from 'node:assert/strict'
import test from 'node:test'
import { runnerImport } from 'vite'

test('분석 시작에만 2시간을 허용하고 조회 제한과 직접 취소를 유지한다', async (t) => {
  const { module: analysis } = await runnerImport<
    typeof import('../src/services/projectAnalysis.ts')
  >('/src/services/projectAnalysis.ts', { configFile: false, envDir: false })
  const timeout = t.mock.method(AbortSignal, 'timeout')
  const controller = new AbortController()
  // 이미 취소한 요청으로 네트워크와 인증 세션 없이 요청별 제한을 확인합니다.
  controller.abort()
  await assert.rejects(analysis.startProjectAnalysis('p', 'v', controller.signal), {
    name: 'AbortError',
  })
  await assert.rejects(analysis.getProjectAnalysisJob('p', 'v', 'j', controller.signal), {
    name: 'AbortError',
  })
  assert.deepEqual(
    timeout.mock.calls.map((call) => call.arguments[0]),
    [7_200_000, 35_000],
  )
})
