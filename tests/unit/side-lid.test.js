import test from 'node:test'
import assert from 'node:assert/strict'
import { crewOrder } from '../../tools/stand-crew.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { moveStation, finishPoint } from '../../src/layout.js'
import { clearance } from '../../src/aisle.js'
import { staffAlert } from '../../src/staff.js'

function shift() {
  const s = crewOrder()
  act(s, '接杯区域', 1)
  return s
}

test('玩家守着12号垫，阿满绕开玩家分别从两边盖杯和出餐', () => {
  const s = shift()
  const p = { x: 2.04, z: 1.12 }
  const stops = []
  for (let n = 0; n < 150 && !s.served; n++) {
    tick(s, 0.1, p)
    const w = s.staff
    assert.ok(Math.hypot(p.x - w.x, p.z - w.z) >= clearance - 1e-8)
    if (w.progress !== 1 || !['封杯', '出餐'].includes(w.target)) continue
    const end = finishPoint(s, w.target)
    stops.push([w.target, w.x])
    for (let i = 0; i <= 10; i++) {
      const t = i / 10
      assert.ok(
        Math.hypot(
          w.x + (end.x - w.x) * t - p.x,
          w.z + (end.z - w.z) * t - p.z,
        ) >= 0.32,
      )
    }
  }
  assert.deepEqual(stops, [
    ['封杯', 1.33],
    ['出餐', 2.73],
  ])
  assert.equal(s.ledger.flows.售茶, 1400)
})

test('封杯台移到后场并横移后，侧身取盖仍跟随实际位置', () => {
  const s = shift()
  moveStation(s, '封杯')
  moveStation(s, '后台')
  s.offsets = { 封杯: 6 }
  const p = { x: 2.01, z: 2.24 }
  for (let n = 0; n < 120; n++) {
    tick(s, 0.1, p)
    if (s.staff.task === '封杯' && s.staff.progress) break
  }
  assert.equal(s.staff.task, '封杯')
  assert.ok(Math.abs(s.staff.x - 2.72) < 1e-6)
  assert.equal(s.staff.z, 2.33)
  assert.equal(s.staff.back, true)
  tick(s, 6, p)
  assert.equal(s.served, 1)
})

test('手伸到一半，脚下畅通但杯盖被人挡住，读档后不能隔人取盖', () => {
  let s = shift()
  const p = { x: 1.24, z: 1.12 }
  for (let n = 0; n < 110; n++) {
    tick(s, 0.1, p)
    if (s.staff.task === '封杯' && s.staff.progress === 2) break
  }
  assert.equal(s.staff.progress, 2)
  assert.equal(s.staff.x, 2.11)
  s = restore(JSON.parse(JSON.stringify(s)))
  const block = { x: 1.64, z: 0.88 }
  assert.ok(Math.hypot(s.staff.x - block.x, s.staff.z - block.z) > clearance)
  tick(s, 2, block)
  assert.match(staffAlert(s), /够不着盖/)
  assert.equal(s.staff.hands[1].lid, false)
  tick(s, 4, { x: 2.34, z: 1.12 })
  assert.match(staffAlert(s), /出餐口/)
  assert.equal(s.staff.hands[1].lid, true)
  assert.equal(s.served, 0)
  tick(s, 5)
  assert.equal(s.served, 1)
})

test('前台七列四排站位，贴台正挡取盖或递杯就等，后退让出伸手空间可绕行', () => {
  for (const z of [0.88, 1.12, 1.36, 1.54]) {
    for (const x of [1.31, 1.4, 1.72, 2.04, 2.16, 2.34, 2.66]) {
      const s = shift()
      tick(s, 15, { x, z })
      if (z <= 1.12 && (x === 1.72 || x === 2.34)) {
        assert.equal(s.served, 0)
        assert.equal(s.staff.target, x === 1.72 ? '封杯' : '出餐')
        assert.equal(s.staff.task, '借过一下！')
      } else assert.equal(s.served, 1, [x, z].join(','))
    }
  }
})
