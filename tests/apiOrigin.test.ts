import assert from 'node:assert/strict'
import test from 'node:test'
import { isTailnetHost } from '../src/services/apiOrigin.ts'

test('tailnet MagicDNS 주소는 같은 출처 API를 사용한다', () => {
  assert.equal(isTailnetHost('g10-server.tail6e93fa.ts.net'), true)
  assert.equal(isTailnetHost('G10-SERVER.TAIL6E93FA.TS.NET.'), true)
})

test('Tailscale CGNAT 주소는 같은 출처 API를 사용한다', () => {
  assert.equal(isTailnetHost('100.104.247.18'), true)
  assert.equal(isTailnetHost('100.64.0.1'), true)
  assert.equal(isTailnetHost('100.127.255.255'), true)
})

test('공개 도메인과 다른 사설 주소는 기존 API 주소를 사용한다', () => {
  assert.equal(isTailnetHost('sspect.live'), false)
  assert.equal(isTailnetHost('sspect.jylabs.dev'), false)
  assert.equal(isTailnetHost('localhost'), false)
  assert.equal(isTailnetHost('100.63.0.1'), false)
  assert.equal(isTailnetHost('100.128.0.1'), false)
  assert.equal(isTailnetHost('100.300.0.1'), false)
  assert.equal(isTailnetHost('192.168.0.10'), false)
  assert.equal(isTailnetHost('evil-ts.net.example.com'), false)
})
