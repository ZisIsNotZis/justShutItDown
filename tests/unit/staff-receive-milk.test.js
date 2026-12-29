import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { openRush } from '../../tools/sim/simulate-open.mjs'
import { financed } from '../../tools/sim/simulate-finance.mjs'
function ready() {
  const s = fresh()
  s.money = 80
  s.dairy.shelf = []
  act(s, '请备料员', 0)
  act(s, '订奶', 0)
  tick(s, 25)
  assert.equal(s.dairy.dock.length, 2)
  act(s, '店员收奶', 0)
  return s
}
test('小禾两手接货，途中不给重订，读档后从原位送入冷柜', () => {
  let s = ready()
  tick(s, 2.4)
  assert.ok(s.prepper.hands.every((c) => c?.tool === '奶盒'))
  assert.equal(s.dairy.dock.length, 0)
  assert.match(act(s, '订奶', 0), /小禾/)
  assert.match(act(s, '打烊', 0), /鲜奶/)
  const pos = s.prepper.x
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(s.prepper.x, pos)
  act(s, '请备料员', 0)
  tick(s, 5)
  assert.equal(s.prepper.milkShelved, 2)
  assert.ok(s.dairy.shelf.every((c) => c.exposed > 1))
  assert.equal(s.ledger.flows.鲜奶进货, -1000)
})
test('有人先取、柜里只差一格，员工只搬余下一盒', () => {
  const s = ready()
  s.dairy.shelf = [{ through: 2 }, { through: 2 }]
  tick(s, 1)
  act(s, '收奶', 1)
  tick(s, 7)
  assert.equal(s.prepper.milkShelved, 1)
  assert.equal(s.dairy.shelf.length, 3)
  assert.equal(s.hands[1].tool, '奶盒')
  act(s, '收奶', 1)
  tick(s, 4)
  assert.equal(s.dairy.dock.length, 1)
  assert.equal(s.prepper.milkShelved, 1)
})
test('撤销分工不丢手里的一盒，离柜超时走到废弃口再洗手', () => {
  const s = ready()
  s.dairy.dock[0].exposed = 89.6
  tick(s, 2)
  assert.equal(s.prepper.hands[0].tool, '奶盒')
  act(s, '店员收奶', 1)
  tick(s, 20)
  assert.equal(s.ledger.wasteMilk, 780)
  assert.deepEqual(s.prepper.dirty, [false, false])
  assert.deepEqual(s.prepper.hands, [null, null])
  assert.equal(s.dairy.dock.length, 1)
})
test('年会、散单、洗切和双手收奶一起到日结', () => {
  const r = openRush(financed(false).s, true, Infinity, 300, null, true)
  assert.equal(r.cartons, 4)
  assert.equal(r.ordered, 2)
  assert.equal(r.missed + r.errors + r.remaining, 0)
  assert.equal(r.served, 129)
  assert.equal(r.sales, 928)
  assert.equal(r.net, 674.24)
})

test('读档后小禾先保住另一手仅余五秒的奶，再去废弃口洗手', () => {
  let s = ready()
  tick(s, 2.4)
  s.prepper.hands[0].exposed = 90
  s.prepper.hands[1].exposed = 85
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 3)
  assert.equal(s.prepper.milkShelved, 1)
  assert.equal(s.dairy.shelf.length, 1)
  assert.ok(s.dairy.shelf[0].exposed > 85 && s.dairy.shelf[0].exposed < 90)
  assert.equal(s.prepper.hands[0].exposed, 90)
  tick(s, 15)
  assert.equal(s.ledger.wasteMilk, 780)
  assert.deepEqual(s.prepper.dirty, [false, false])
})
test('离柜快到期的小禾先跑一趟，不在收奶柜多拿第二盒', () => {
  const s = ready()
  s.dairy.dock[0].exposed = 82
  tick(s, 2.4)
  assert.equal(s.dairy.dock.length, 1)
  assert.equal(s.prepper.hands[1], null)
  tick(s, 15)
  assert.equal(s.prepper.milkShelved, 2)
  assert.equal(s.ledger.wasteMilk ?? 0, 0)
})
