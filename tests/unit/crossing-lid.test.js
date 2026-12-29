import test from 'node:test'
import assert from 'node:assert/strict'
import { crossing } from '../../tools/crossing-lid.mjs'
import { crewOrder } from '../../tools/stand-crew.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { staffSpace, reachClearance, carryPose } from '../../src/staff-space.js'
import { carryStep, trayReach } from '../../src/aisle.js'

for (const second of [false, true])
  test(
    (second ? '双人' : '单人') + '连续穿行，中心忽空忽占不反复撤回侧面取盖动作',
    () => {
      for (const period of [0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 0])
        for (let i = 0; i < 12; i++) {
          const run = crossing(period, (i * Math.PI) / 6, second)
          assert.equal(run.served, 1, JSON.stringify({ period, i, run }))
          assert.equal(run.resets, 0)
          assert.equal(run.contact, 0)
        }
    },
  )

test('封杯中途读档，横移和搬台的长步都不能扫过手臂，能立即后退', () => {
  let s = crewOrder()
  act(s, '接杯区域', 1)
  for (let i = 0; i < 110; i++) {
    tick(s, 0.1, { x: 1.24, z: 1.12 })
    if (s.staff.task === '封杯' && s.staff.progress === 2) break
  }
  s = restore(JSON.parse(JSON.stringify(s)))
  const space = staffSpace(s)
  const { x, z, armLane: a } = space.at(-1)
  assert.ok(a)
  const start = { x: 1.2, z: 0.88, yaw: 0 }
  const goal = { ...start, x: 2.3 }
  const stop = carryStep(start, goal, false, null, space)
  const bodyOnly = carryStep(start, goal, false, null, [s.staff])
  assert.ok(stop.x < bodyOnly.x)
  assert.ok(
    Math.abs(
      Math.abs((stop.x - x) * a.z - (stop.z - z) * a.x) - reachClearance,
    ) < 1e-8,
  )
  assert.deepEqual(carryStep(stop, start, false, null, space), start)
  const raised = (pose) => ({ ...pose, z: pose.z + trayReach })
  const tray = carryStep(raised(start), raised(goal), true, null, space)
  assert.ok(Math.abs(tray.x - stop.x) < 1e-8)
  tick(s, 0.1, stop)
  assert.ok(s.staff.hands[1].lid)
  assert.equal(staffSpace(s).length, 1)
})

test('两杯冰沙遇连续穿行，分手绕行或一起端都不能挤进玩家，核完再计售出', () => {
  let paired = 0
  for (const second of [false, true])
    for (const period of [0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 0])
      for (let i = 0; i < 12; i++) {
        const run = crossing(period, (i * Math.PI) / 6, second, true, 22)
        assert.equal(run.served, 2, JSON.stringify({ period, i, second, run }))
        assert.equal(run.contact, 0)
        assert.equal(run.errors, 0)
        assert.equal(run.packed, 2)
        if (run.paired) paired++
      }
  assert.ok(paired > 0 && paired < 192)
})

test('左右杯各占空间，收拢后留出杯沿间隙，放下一杯立即让出对应通道', () => {
  const w = {
    x: 0,
    z: 0,
    heading: 0,
    walking: true,
    hands: [{ label: {} }, { label: {} }],
  }
  const s = { staff: w }
  Object.assign(w, carryPose(w, [{ x: 0.45, z: -0.52 }]))
  assert.ok(w.tucked)
  const [, l, r] = staffSpace(s)
  assert.ok(r.x - l.x > 0.196)
  assert.equal(r.x, -l.x)
  const start = { x: 1, z: -0.5, yaw: 0 },
    end = { x: 0, z: -0.5, yaw: 0 }
  const stop = () => carryStep(start, end, false, null, staffSpace(s))
  assert.ok(stop().x > r.x)
  w.hands[1] = null
  assert.ok(stop().x < r.x)
  w.hands[0] = null
  assert.deepEqual(stop(), end)
})
