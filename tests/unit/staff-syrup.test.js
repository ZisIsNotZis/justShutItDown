import { handover } from '../../tools/mixed-sugar.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { tasks } from '../../src/hygiene.js'
import test from 'node:test'
import assert from 'node:assert/strict'

function waiting(reader = true) {
  const s = handover(reader)
  act(s, 8, 0)
  s.syrup.left = 1
  act(s, '店员奶糖', 1)
  for (let i = 0; i < 110 && !s.staff.hands[0]?.tool; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[0]?.tool, '糖瓶')
  assert.equal(s.staff.hands[0].count, 20)
  assert.equal(s.staff.x, -0.47)
  assert.equal(s.staff.hands[1].sugar, 1)
  assert.ok(tasks(s).includes('等阿满归还糖瓶'))
  return s
}
test('糖泵只剩半份，带原杯换满瓶，空瓶归架后只补一泵', () => {
  for (const reader of [false, true]) {
    let s = waiting(reader)
    s = restore(JSON.parse(JSON.stringify(s)))
    for (let i = 0; i < 30 && s.staff.hands[0]?.count; i++) tick(s, 0.1)
    assert.equal(s.staff.x, 0.21)
    assert.equal(s.staff.hands[0].count, 0)
    assert.equal(s.syrup.left, 20)
    assert.equal(s.syrup.empty, 0)
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 15)
    assert.equal(s.staff.served, 1)
    assert.equal(s.syrup.left, 19)
    assert.equal(s.syrup.full, 4)
    assert.equal(s.syrup.empty, 1)
    assert.equal(s.ledger.flows.糖浆, -20)
  }
})
test('搭档抢先装瓶、撤销派工或订单失效时退回手中整瓶', () => {
  for (const why of ['抢先', '撤销', '失效']) {
    const s = waiting()
    if (why === '抢先')
      for (const id of ['糖瓶架', '糖泵', '糖瓶架']) act(s, id, 1)
    if (why === '撤销') act(s, '店员奶糖', 1)
    if (why === '失效') s.book.queue = []
    tick(s, 15)
    assert.equal(s.syrup.full, why === '抢先' ? 4 : 5)
    assert.equal(s.syrup.empty, why === '抢先' ? 1 : 0)
    assert.equal(s.staff.served, why === '抢先' ? 1 : 0)
    assert.ok(s.staff.hands.every((c) => !c))
  }
})
test('未开奶且糖泵已空，取糖先于开盒，双手不挤占', () => {
  const s = handover(true, false)
  s.syrup.left = 0
  act(s, '店员奶糖', 1)
  for (let i = 0; i < 100 && !s.syrup.left; i++) tick(s, 0.1)
  assert.equal(s.syrup.left, 20)
  assert.equal(s.kitchen.milk, 0)
  tick(s, 23)
  assert.equal(s.staff.served, 2)
  assert.equal(s.syrup.left, 17)
  assert.equal(s.kitchen.milk, 520)
})
