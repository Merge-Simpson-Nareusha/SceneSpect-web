import assert from 'node:assert/strict'
import test from 'node:test'
import {
  getContainedVideoRect,
  groupNearbyComments,
  isCommentAtTime,
  isCommentPosition,
  normalizeVideoPosition,
  positionPickerReducer,
} from '../src/components/project-work/issuePositions.ts'

test('좌표는 0과 1을 포함하고 비정상 값 또는 좌표가 없는 데이터는 제외한다', () => {
  assert.equal(isCommentPosition({ x: 0, y: 1 }), true)
  for (const value of [
    null,
    undefined,
    {},
    { x: 0 },
    { x: -0.1, y: 0 },
    { x: '0', y: 1 },
    { x: 0, y: Infinity },
    { x: NaN, y: 1 },
    { x: 1.01, y: 0 },
  ]) {
    assert.equal(isCommentPosition(value), false)
  }
})

test('레터박스와 필러박스 여백은 제외하고 같은 프레임 위치를 동일하게 계산한다', () => {
  const landscape = { width: 1920, height: 1080 }
  const letterbox = getContainedVideoRect({ width: 960, height: 800 }, landscape)
  assert.deepEqual(letterbox, { left: 0, top: 130, width: 960, height: 540 })
  assert.equal(normalizeVideoPosition({ x: 480, y: 129 }, letterbox!), null)
  assert.deepEqual(normalizeVideoPosition({ x: 0, y: 130 }, letterbox!), { x: 0, y: 0 })
  assert.deepEqual(normalizeVideoPosition({ x: 960, y: 670 }, letterbox!), { x: 1, y: 1 })
  assert.deepEqual(normalizeVideoPosition({ x: 240, y: 535 }, letterbox!), { x: 0.25, y: 0.75 })

  const pillarbox = getContainedVideoRect({ width: 1200, height: 540 }, landscape)
  assert.deepEqual(pillarbox, { left: 120, top: 0, width: 960, height: 540 })
  assert.equal(normalizeVideoPosition({ x: 119, y: 200 }, pillarbox!), null)
  assert.deepEqual(normalizeVideoPosition({ x: 360, y: 405 }, pillarbox!), { x: 0.25, y: 0.75 })
  assert.equal(getContainedVideoRect({ width: 0, height: 720 }, landscape), null)
  assert.equal(getContainedVideoRect({ width: 960, height: 800 }, { width: NaN, height: 0 }), null)
})

test('좌표 지정 중에만 위치를 받아들이고 재지정과 취소를 처리한다', () => {
  const first = { time: 0, position: { x: 0, y: 1 } }
  const next = { time: 12.5, position: { x: 0.5, y: 0.75 } }
  assert.equal(positionPickerReducer(null, { type: 'select', selection: first }), null)
  const started = positionPickerReducer(null, { type: 'start' })
  assert.deepEqual(started, { selection: null })
  const selected = positionPickerReducer(started, { type: 'select', selection: first })
  assert.deepEqual(selected, { selection: first })
  assert.equal(positionPickerReducer(selected, { type: 'start' }), selected)
  assert.equal(
    positionPickerReducer(selected, { type: 'select', selection: { ...first, time: -1 } }),
    selected,
  )
  const reselected = positionPickerReducer(selected, { type: 'select', selection: next })
  assert.deepEqual(reselected, { selection: next })
  assert.equal(positionPickerReducer(reselected, { type: 'cancel' }), null)
})

test('현재 시점의 마커만 일치하고, 가까운 마커는 영상의 표시 크기에 따라 묶인다', () => {
  assert.equal(isCommentAtTime(10, 10.25), true)
  assert.equal(isCommentAtTime(10, 9.7), false)
  assert.equal(isCommentAtTime(0, 0), true)
  assert.equal(isCommentAtTime(10, NaN), false)
  const comments = [
    { id: 'first', time: 10, position: { x: 0.25, y: 0.5 } },
    { id: 'nearby', time: 10, position: { x: 0.28, y: 0.5 } },
    { id: 'far', time: 10, position: { x: 0.8, y: 0.5 } },
  ]
  assert.deepEqual(groupNearbyComments(comments, { width: 600, height: 400 }), [
    comments.slice(0, 2),
    comments.slice(2),
  ])
  assert.deepEqual(
    groupNearbyComments(comments, { width: 1200, height: 800 }),
    comments.map((comment) => [comment]),
  )
})
