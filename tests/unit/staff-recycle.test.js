import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { rush } from '../../tools/sim/simulate-guided-rush.mjs'
import { tasks } from '../../src/hygiene.js'
function setup(flats = 18) {
  const s = fresh()
  s.supply.flats = flats
  s.prep.rinds = 4
  act(s, '请备料员', 0)
  act(s, '店员清皮', 0)
  act(s, '店员清皮', 1)
  return s
}
function until(s, check) {
  for (let i = 0; i < 300 && !check(); i++) tick(s, 0.05)
  assert.ok(check(), s.prepper.task)
}
test('提袋捎纸板，每袋最多一捆；中途休息和读档后送完两处、洗净双手', () => {
  let s = setup(28)
  until(s, () => s.prepper.hands[1])
  assert.equal(s.prepper.hands[0].tool, '厨余袋')
  assert.equal(s.prepper.hands[1].count, 10)
  act(s, '请备料员', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  until(s, () => s.prepper.recycled)
  assert.equal(s.ledger.trash, undefined)
  assert.ok(tasks(s).some((t) => t.includes('纸板')))
  tick(s, 18)
  assert.equal(s.ledger.trash.bags, 1)
  assert.deepEqual(s.prepper.dirty, [false, false])
  assert.equal(s.supply.flats, 18)
  assert.equal(s.ledger.flows.纸板回收, 200)
})
test('搭档先取一捆，小禾不追剩下八张，也不重复收款', () => {
  const s = room(setup())
  until(s, () => s.prepper.task === '取纸板')
  command(s, 1, { id: '旧纸板', h: 0 })
  tick(s, 17)
  assert.equal(s.ledger.trash.bags, 1)
  assert.equal(s.supply.flats, 8)
  assert.equal(s.ledger.flows.纸板回收, undefined)
  assert.equal(s.partner.hands[0].count, 10)
})
test('清皮和回收独立排班，架满时单跑，右手没洗完不能打烊', () => {
  const s = setup(32)
  act(s, '店员清皮', 0)
  until(s, () => s.prepper.recycled)
  assert.deepEqual(s.prepper.dirty, [false, true])
  assert.ok(tasks(s).some((t) => t.includes('纸板')))
  tick(s, 15)
  assert.deepEqual(s.prepper.dirty, [false, false])
  assert.equal(s.prep.rinds, 4)
  assert.equal(s.supply.flats, 22)
})
test('百杯前有29张旧纸板，三趟顺路回收，不影响十箱瓜和五袋厨余', () => {
  const r = rush(100, 'auto', 0.3, false, 3, true, { flats: 29, recycle: true })
  assert.deepEqual(
    [r.served, r.bags, r.received, r.flats, r.recycled, r.paper],
    [100, 5, 10, 9, 30, 600],
  )
  const waited = rush(
    100,
    'auto',
    0.3,
    false,
    3,
    true,
    { flats: 29, recycle: true },
    true,
  )
  console.log('百杯等下放 / 边补边接', waited.t, r.t, waited.walked, r.walked)
  assert.equal(waited.served, r.served)
  assert.equal(waited.errors + waited.spilled + waited.missed, 0)
  assert.equal(waited.tea, r.tea)
  assert.equal(waited.bags, r.bags)
  assert.equal(waited.recycled, r.recycled)
  assert.ok(r.t < waited.t)
  assert.ok(r.saved && r.t < r.due)
  assert.equal(r.errors + r.missed + r.spilled, 0)
})
test('纸板架被占，提袋直接送绿桶，不在左墙干等', () => {
  const s = setup()
  until(s, () => s.prepper.hands[0])
  tick(s, 1, { x: -3.66, z: 1.54 })
  tick(s, 13)
  assert.equal(s.ledger.trash.bags, 1)
  assert.equal(s.supply.flats, 18)
  assert.deepEqual(s.prepper.dirty, [false, false])
})
test('小禾送果皮途中投入湿茶包，回来先洗手，不为新袋里的一包茶再跑一趟', () => {
  const s = setup(0)
  until(s, () => s.prepper.hands[0]?.tool === '厨余袋')
  s.hands[0] = { tool: '湿茶包', count: 1 }
  act(s, '倒掉', 0)
  assert.equal(s.bin.tea, 1)
  tick(s, 24)
  assert.equal(s.prepper.trashBags, 1)
  assert.deepEqual(s.prepper.dirty, [false, false])
  assert.equal(s.bin.tea, 1)
  s.prep.rinds = 4
  tick(s, 24)
  assert.equal(s.prepper.trashBags, 2)
  assert.deepEqual(s.ledger.trash, { bags: 2, peels: 8, tea: 1 })
})
