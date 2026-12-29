import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { nextCarton } from '../../src/milk-lots.js'
import { trackPlaces, placeKey } from '../../src/occupancy.js'
import { room } from '../../src/coop.js'
import { handover } from '../../tools/mixed-sugar.mjs'
const mixed = () => [
  { through: 3, exposed: 14 },
  { through: 3, small: true },
  { through: 3, consigned: true },
]
test('夹子跟盒走，先开临期，收班保留，寄售只在开盒时付款', () => {
  const s = fresh()
  s.dairy.shelf = mixed()
  const before = s.money
  assert.match(act(s, '夹奶2', 0), /寄售/)
  assert.equal(s.money, before)
  assert.equal(s.kitchen.milk, 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  const r = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(r.day, 2)
  assert.ok(nextCarton(r.dairy.shelf).consigned)
  const cash = r.money
  act(r, '鲜奶', 1)
  assert.equal(r.money, cash - 6)
  assert.equal(r.ledger.milkLots.chosen, 1)
  assert.equal(r.dairy.shelf.length, 2)
  assert.equal(nextCarton(r.dairy.shelf).exposed, 14)
})
test('同日换夹、取消不改离柜时间，脏手和占用手不能重排，过期要先撤', () => {
  const s = fresh()
  s.dairy.shelf = mixed()
  const shelf = s.dairy.shelf
  s.clean.hands[0] = true
  assert.match(act(s, '夹奶1', 0), /洗手/)
  act(s, '取杯', 1)
  assert.match(act(s, '夹奶1', 1), /空手/)
  assert.equal(nextCarton(shelf), shelf[0])
  s.hands[1] = null
  act(s, '夹奶2', 1)
  act(s, '夹奶1', 1)
  assert.deepEqual(
    shelf.map((c) => !!c.clip),
    [false, true, false],
  )
  act(s, '夹奶1', 1)
  assert.deepEqual(shelf, mixed())
  shelf[0].through = 1
  assert.match(act(s, '夹奶1', 1), /先用/)
  shelf[0].through = 0
  assert.match(act(s, '鲜奶', 1), /不能开/)
  assert.match(act(s, '夹奶1', 1), /先空手点蓝牌/)
  assert.equal(shelf.length, 3)
  act(s, '夹奶0', 1)
  assert.equal(s.ledger.wasteMilk, 780)
  assert.equal(s.kitchen.milk, 0)
})
test('换批、夹选和取消后延迟送达的选盒和开奶都不执行', () => {
  const s = room()
  s.dairy.shelf = mixed()
  const t = trackPlaces()
  const packet = (id) => ({ id, h: 0, revision: t.snapshot(s)[placeKey(id)] })
  const a = packet('夹奶1'),
    b = packet('鲜奶')
  assert.match(
    t.apply(s, a, {}, () => act(s, a.id, 0)),
    /下次开奶/,
  )
  for (const cmd of [a, b])
    assert.match(
      t.apply(s, cmd, {}, () => assert.fail()),
      /奶架变了/,
    )
  const other = packet('夹奶0')
  s.dairy.shelf[0] = { ...s.dairy.shelf[0] }
  assert.match(t.changed(s, other), /奶架变了/)
})
test('阿满按黄夹开小盒，交两杯后余一份，保留未选大盒', () => {
  const s = handover(true, false)
  s.dairy.shelf = mixed()
  act(s, '夹奶1', 0)
  act(s, '店员奶糖', 1)
  tick(s, 28)
  assert.equal(s.staff.served, 2)
  assert.equal(s.kitchen.milk, 130)
  assert.equal(s.ledger.milkLots.chosen, 1)
  assert.equal(s.dairy.shelf[0].exposed, 14)
})
