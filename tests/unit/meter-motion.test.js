import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { cup, pads } from '../../src/prep.js'
import { meterFrame, milkFraction } from '../../src/meter-motion.js'
import { meterPose } from '../../src/milk-meter-view.js'
import * as T from 'three'
function triple() {
  const s = fresh()
  act(s, '鲜奶', 0)
  act(s, '定量奶壶', 0)
  for (let i = 0; i < 3; i++) act(s, '鲜奶', 0)
  for (const i of [9, 10, 11]) {
    s.slots[i] = { ...cup(), tea: 220 }
    act(s, i, 0)
  }
  return s
}
test('同帧三个落点逐杯压下，壶和杯子的可见份数守恒，重载不重扣', () => {
  let s = triple()
  const stream = new Set()
  for (let i = 0; i < 65; i++) {
    if (i === 22) s = restore(JSON.parse(JSON.stringify(s)))
    const jug = s.hands[0]
    const f = meterFrame(s, jug)
    const sum = [9, 10, 11].reduce(
      (v, id) => v + milkFraction(s, jug, id),
      f.count,
    )
    assert.ok(Math.abs(sum - 3) < 1e-8)
    if (f.flow) stream.add(f.id)
    tick(s, 0.01)
  }
  assert.deepEqual([...stream], [9, 10, 11])
  assert.equal(s.kitchen.milk, 390)
  assert.equal(s.hands[0].count, 0)
})
test('中途取杯、原杯放回、换新杯或封盖均不再出流', () => {
  for (const action of ['取', '回', '换', '盖']) {
    const s = triple()
    tick(s, 0.24)
    const jug = s.hands[0]
    assert.equal(meterFrame(s, jug).flow, true)
    if (action === '盖') s.slots[10].lid = true
    else {
      act(s, 10, 1)
      if (action === '回') act(s, 10, 1)
      if (action === '换') s.slots[10] = { ...cup(), milk: 130 }
    }
    assert.ok(!meterFrame(s, jug).flow)
    assert.equal(milkFraction(s, jug, 10), 1)
    tick(s, 0.2)
    assert.equal(meterFrame(s, jug).id, 11)
  }
})
test('两种视角的壶嘴在三次出奶时都对准实际杯垫', () => {
  const s = triple()
  const part = (x, y, z, a, b, d, color, id, parent) => {
    const m = new T.Mesh()
    ;(parent ?? id).add(m)
    m.position.set(x, y, z)
    return m
  }
  for (const pitch of [0, -0.42]) {
    const root = new T.Group(),
      anchor = new T.Group()
    root.add(anchor)
    root.position.set(1, 1.57, 1.54)
    root.rotation.set(pitch, 0.21, 0, 'YXZ')
    const show = meterPose(
      root,
      anchor,
      part,
      part,
      1,
      new T.Vector3(0.23, -0.14, -0.54),
    )
    for (const id of [9, 10, 11]) {
      s.time = 0.115 + (id - 9) * 0.16
      show(s, s.hands[0])
      const [x, z] = pads[id]
      const nozzle = anchor.localToWorld(new T.Vector3(0, -0.15, 0))
      assert.ok(nozzle.distanceTo(new T.Vector3(x, 1.33, z)) < 1e-7)
    }
  }
})
