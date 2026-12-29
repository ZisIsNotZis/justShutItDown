import test from 'node:test'
import assert from 'node:assert/strict'
import { stationMix } from '../../src/station-audio.js'
function listen(x, z, y = 0) {
  return stationMix({ position: { x: 0, z: 0 }, rotation: { y } }, x, z)
}
test('两台设备各自定位，转身后左右互换，背后仍能听见', () => {
  const front = listen(-2, -1),
    rear = listen(2, 1)
  assert.ok(front.pan < 0 && rear.pan > 0)
  assert.ok(
    rear.level > 0 && rear.level < front.level && rear.cutoff < front.cutoff,
  )
  assert.ok(listen(-2, -1, Math.PI).pan > 0 && listen(2, 1, Math.PI).pan < 0)
  assert.ok(listen(-5, -2.5).level < front.level)
})
test('经过出水口时声像连续，极近处不放大，正侧面保留远耳信号', () => {
  assert.equal(listen(0, 0).level, 1)
  assert.ok(Math.abs(listen(0.001, 0).pan - listen(-0.001, 0).pan) < 0.01)
  assert.ok(Math.abs(listen(0, 1, Math.PI / 2).pan) < 1)
})
