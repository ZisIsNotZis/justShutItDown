import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adaptiveResolution } from '../../src/adaptive-resolution.js'
test('持续丢帧逐档降到下限，稳定余量才逐档恢复', () => {
  const q = adaptiveResolution()
  let now = 0
  const run = (n, dt) =>
    Array.from({ length: n }, () => q.sample((now += dt))).filter(Boolean)
  assert.deepEqual(run(200, 50), [0.875, 0.75, 0.625])
  assert.deepEqual(run(600, 33.33), [])
  assert.deepEqual(run(300, 16.67), [])
  assert.deepEqual(run(1000, 16.67), [0.75, 0.875, 1])
})
test('单次长帧、后台间隔、暂停和改尺寸不累积成降档', () => {
  const q = adaptiveResolution()
  let now = 0
  for (let i = 0; i < 20; i++) {
    for (let n = 0; n < 28; n++) assert.equal(q.sample((now += 50)), undefined)
    if (i % 2) q.reset()
    else assert.equal(q.sample((now += 2000)), undefined)
  }
  q.reset(0.75)
  for (let i = 0; i < 400; i++)
    assert.equal(q.sample((now += i % 60 ? 33 : 350)), undefined)
})
