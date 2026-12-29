import { receiverPose } from '../../src/receiver-motion.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { career } from '../../tools/sim/simulate-career.mjs'
import { rush } from '../../tools/sim/simulate-guided-rush.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { crates } from '../../src/supply.js'
import { workerFootprint, carryStep } from '../../src/aisle.js'
function setup(n = 1) {
  const { s } = career({ shifts: 5 })
  act(s, n === 1 ? '订瓜' : '订三箱', 0)
  tick(s, 18)
  for (const id of ['请备料员', '接单开关', '接单开关']) act(s, id, 0)
  act(s, '店员备瓜', 1)
  return s
}
test('小禾双手占箱，暂停仍入筐。读档不复制货，入筐前不能订下一批', () => {
  let s = setup()
  tick(s, 0.8)
  assert.deepEqual(
    s.prepper.hands.map((c) => c.tool),
    ['瓜箱', '托箱'],
  )
  const through = s.prepper.hands[0].through
  const money = s.money
  assert.match(act(s, '订瓜', 0), /小禾/)
  assert.equal(s.money, money)
  act(s, '请备料员', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 6)
  assert.equal(s.supply.stock, 2)
  assert.deepEqual(s.supply.stockLots, [{ through }, { through }])
  assert.equal(s.prepper.received, 1)
  assert.deepEqual(s.prepper.hands, [null, null])
  assert.equal(crates(s.supply), 0)
  act(s, '订瓜', 0)
  assert.equal(s.money, money - 8)
})
test('搭档先入筐，小禾把手里的箱子放回后门，三箱守恒', () => {
  const s = room(setup(3))
  tick(s, 0.7)
  assert.equal(s.prepper.hands[0].tool, '瓜箱')
  command(s, 1, { id: '收货', h: 0 })
  command(s, 1, { id: '取瓜', h: 0 })
  act(s, '请备料员', 0)
  tick(s, 5)
  assert.deepEqual(s.prepper.hands, [null, null])
  assert.equal(crates(s.supply), 2)
  assert.equal(s.supply.stock, 2)
  assert.equal(s.prepper.received, undefined)
})
test('箱沿挡人，前路被占不穿过去；让开后继续搬', () => {
  const s = setup()
  tick(s, 0.5)
  const w = s.prepper
  assert.ok(workerFootprint(w).length > 3)
  const z = w.z
  const player = { x: w.x + 0.59, z: 1.15, yaw: 0 }
  tick(s, 2, player)
  assert.equal(w.z, z)
  assert.equal(w.task, '借过一下！')
  const pos = carryStep(
    player,
    { ...player, z: 2.5 },
    false,
    null,
    workerFootprint(w),
  )
  assert.ok(pos.z < z - 0.49)
  tick(s, 4)
  assert.equal(w.received, 1)
})
test('过期到货仍由店主处理，小禾不擅自报废', () => {
  const s = setup()
  s.supply.dockThrough = s.day - 1
  tick(s, 8)
  assert.equal(crates(s.supply), 1)
  assert.equal(s.prepper.received, undefined)
  assert.equal(s.ledger.wasteFruit, 0)
})
for (const meter of [false, true])
  test('两人分工百杯，十箱进货无重订 ' + meter, () => {
    const r = rush(100, 'auto', 0.3, meter, 3, true)
    assert.deepEqual(
      [r.received, r.loaded, r.staff, r.served],
      [10, 20, 100, 100],
    )
    assert.ok(r.saved && r.t < r.due)
    assert.deepEqual([r.spent, r.errors, r.spilled, r.missed], [-8000, 0, 0, 0])
  })
test('从第三层抬起到越过筐沿，动作随存档恢复，落箱才算入库', () => {
  let s = setup(3)
  for (let i = 0; i < 12 && !s.prepper.lift; i++) tick(s, 0.05)
  const w = s.prepper
  assert.equal(w.lift.level, 2)
  const at = receiverPose({ ...s, time: w.lift.at })
  assert.ok(Math.abs(at.y - 1.623) < 1e-6)
  assert.equal(at.yaw, -Math.PI)
  tick(s, 0.25)
  const mid = receiverPose(s)
  assert.ok(mid.yaw > -Math.PI && mid.yaw < -Math.PI / 2)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(receiverPose(s), mid)
  for (let i = 0; i < 60 && s.prepper.progress < 6; i++) tick(s, 0.05)
  assert.equal(s.supply.stock, 0)
  assert.ok(receiverPose(s).reach > 0.9)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 0.11)
  assert.equal(receiverPose(s), undefined)
  assert.equal(s.supply.stock, 2)
  assert.equal(crates(s.supply), 2)
})
test('只挡住转身弧线时不会提前从货架扣货', () => {
  const s = setup()
  tick(s, 1.5, { x: -3.46, z: 2.99 })
  assert.equal(crates(s.supply), 1)
  assert.equal(s.prepper.task, '借过一下！')
  tick(s, 5)
  assert.equal(s.prepper.received, 1)
})
