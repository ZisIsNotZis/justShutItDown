import { act, tick, restore } from '../../src/shop.js'
import {
  station,
  supply,
  until,
  compare,
  compareRows,
} from '../../tools/sim/simulate-trips.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
test('两轮各四杯，同一工牌区分手取空袋与撑袋架开袋，切段日计不重置', () => {
  const s = compare()
  assert.deepEqual(s.monitor.reference.trips, {
    starts: 3,
    pairs: 1,
    manual: 1,
    opened: 0,
  })
  assert.deepEqual(s.monitor.current.trips, {
    starts: 2,
    pairs: 2,
    manual: 0,
    opened: 1,
  })
  const d = s.ledger.motion
  assert.equal(d.cups, 8)
  for (const k of ['starts', 'pairs', 'manual', 'opened'])
    assert.equal(
      d.trips[k],
      s.monitor.reference.trips[k] + s.monitor.current.trips[k],
    )
  assert.equal(s.opener.used, 1)
  assert.equal(s.ledger.flows.打包袋, -50)
})
test('换段时已经接了第一杯，续接的第二杯不能算作新段完整双杯，日计仍记双杯', () => {
  let s = station()
  supply(s)
  until(s, () => s.staff.packed === 1 && s.staff.hands[1]?.label)
  assert.equal(s.monitor.current.trips.pending, true)
  act(s, '动线留样', 0)
  const old = structuredClone(s.monitor.reference)
  s = reload(s)
  until(s, () => s.staff.hands.every((c) => c?.label))
  assert.equal(s.monitor.current.carry.left.starts, 0)
  assert.equal(s.monitor.current.carry.left.metres, 0)
  assert.equal(s.monitor.current.trips.carried, true)
  assert.equal(s.monitor.current.trips.starts, 0)
  assert.equal(s.monitor.current.trips.pairs, 0)
  assert.equal(s.ledger.motion.trips.pairs, 1)
  assert.deepEqual(s.monitor.reference, old)
  until(s, () => s.served === 4)
  assert.equal(s.monitor.current.trips.starts, 1)
  assert.equal(s.monitor.current.cups, 3)
})
test('玩家开袋不记给员工，旧段不补推趟数，手环与接杯页分开', () => {
  let s = station()
  supply(s)
  act(s, '撑袋架', 0)
  act(s, '整摞袋', 0)
  act(s, '撑袋架', 0)
  act(s, 3, 0)
  act(s, '加冰', 0)
  act(s, '封杯', 0)
  act(s, '甲位', 0)
  tick(s, 1)
  assert.equal(s.monitor.current.trips.opened, 0)
  delete s.monitor.current.carry
  delete s.ledger.motion.carry
  delete s.monitor.current.trips
  delete s.ledger.motion.trips
  s = reload(s)
  tick(s, 0.2)
  assert.ok(s.monitor.current.carry.partial)
  assert.ok(s.ledger.motion.carry.partial)
  assert.ok(s.monitor.current.trips.partial)
  assert.ok(s.ledger.motion.trips.partial)
  act(s, '接杯明细', 0)
  act(s, '当班手环', 0)
  assert.match(act(s, '接杯明细', 0), /切回/)
  act(s, '当班手环', 0)
  assert.ok(s.monitor.details)
  until(s, () => s.served === 4)
  assert.equal(s.monitor.current.trips.opened, 0)
  assert.equal(s.monitor.current.trips.manual, 0)
  assert.equal(s.monitor.current.cups, 3)
})
test('相同双手四杯，工牌按首杯落点分排，日结不重复计算同行的第二杯', () => {
  const s = reload(compareRows())
  const a = s.monitor.reference,
    b = s.monitor.current
  assert.deepEqual(a.trips, b.trips)
  assert.equal(a.carry.left.starts, 2)
  assert.equal(b.carry.right.starts, 2)
  assert.equal(a.carry.right.metres + b.carry.left.metres, 0)
  assert.ok(a.carry.left.metres > b.carry.right.metres)
  assert.deepEqual(s.ledger.motion.carry, {
    left: a.carry.left,
    right: b.carry.right,
  })
})
test('反向先跑右排，持杯中留样读档再换排，全天里程按员工实际移动只记一次', () => {
  let s = station()
  for (const id of ['撑袋架', '整摞袋', '撑袋架', '接杯区域']) act(s, id, 0)
  const observed = { left: 0, right: 0 }
  for (const side of ['right', 'left']) {
    const right = side === 'right'
    if (!right) for (let i = 0; i < 3; i++) act(s, '接杯区域', 0)
    supply(s, right ? 8 : 3)
    const end = s.time + 70
    let cut = false
    while (s.served < (right ? 4 : 8)) {
      assert.ok(s.time < end)
      const loaded = s.staff.hands.some((c) => c?.label)
      if (right && loaded && !cut && s.staff.packed >= 2) {
        act(s, '动线留样', 0)
        s = reload(s)
        cut = true
      }
      const x = s.staff.x,
        z = s.staff.z
      tick(s, 0.05)
      if (loaded) observed[side] += Math.hypot(s.staff.x - x, s.staff.z - z)
    }
    if (right) assert.ok(cut)
    assert.ok(
      Math.abs(s.ledger.motion.carry[side].metres - observed[side]) < 1e-6,
    )
  }
  assert.ok(observed.right < observed.left)
})
