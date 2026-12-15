import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { runnerImport } from 'vite'

const { module: agreement } = await runnerImport<
  typeof import('../src/components/auth/TermsAgreement.tsx')
>('/src/components/auth/TermsAgreement.tsx', {
  configFile: false,
  envDir: false,
  oxc: { jsx: { runtime: 'automatic' } },
})

test('가입 약관의 동의 문구는 한 번만 표시하고 필수와 선택을 구분한다', () => {
  for (const [title, expected, required] of [
    ['개인정보 수집·이용 동의', '개인정보 수집·이용 동의', true],
    ['SceneSpect 서비스 이용약관', 'SceneSpect 서비스 이용약관 동의', true],
    ['마케팅 정보 수신 동의', '마케팅 정보 수신 동의', false],
  ] as const) {
    const html = renderToStaticMarkup(
      createElement(agreement.default, {
        variant: 'default',
        term: { id: 'one', code: 'test', version: '1', title, content: '', required },
        checked: required,
        onChange: () => {},
      }),
    )
    assert.ok(html.includes(`>${expected}</span>`))
    assert.doesNotMatch(html, /동의\s+동의/)
    assert.ok(html.includes(required ? '>필수</span>' : '>선택</span>'))
    assert.equal(html.includes('checked=""'), required)
  }
})
