import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shiftOrders } from '../../src/shift-orders.js'

test('回店只算还没交的杯，预约久等线和最早撤单分开看，不挪签', () => {
  const queue = Object.freeze([
    { id: 7, left: 2, qty: 100, start: 0, pickupAt: 90, due: 110 },
    { id: 8, left: 6, qty: 12, start: 0, due: 120 },
  ])
  const s = { time: 90, book: { queue } }
  assert.equal(
    shiftOrders(s),
    '2 单待交 8 杯　·　#8 距久等 0 秒　·　#7 余 2 杯，距撤单 20 秒',
  )
  s.time += 0.1
  assert.match(shiftOrders(s), /1 单已久等.*#7 距久等 14 秒/)
  s.time = 107
  assert.match(shiftOrders(s), /2 单已久等.*#7 余 2 杯，距撤单 3 秒/)
  s.phase = 'closed'
  assert.equal(shiftOrders(s), '')
  assert.equal(shiftOrders({ book: { queue: [] } }), '')
})

import { PerspectiveCamera } from 'three'
import { faceCounter } from '../../src/wayfinding.js'
test('转回前台走短弧，保留手里杯子的俯视角和站位', () => {
  const cam = new PerspectiveCamera()
  for (const yaw of [-20 * Math.PI + 0.4, Math.PI, 2 * Math.PI - 0.2]) {
    cam.rotation.set(-0.43, yaw, 0, 'YXZ')
    const turn = faceCounter(cam)
    assert.equal(turn(0.04), false)
    assert.ok(Math.abs(cam.rotation.y - yaw) < Math.PI)
    assert.equal(turn(0.4), true)
    assert.ok(Math.abs(cam.rotation.y - yaw) <= Math.PI)
    assert.ok(Math.abs(Math.cos(cam.rotation.y) - 1) < 1e-9)
    assert.equal(cam.rotation.x, -0.43)
    assert.equal(cam.position.length(), 0)
  }
})
