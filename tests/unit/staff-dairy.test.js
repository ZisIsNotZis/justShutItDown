import { handover } from '../../tools/mixed-sugar.mjs'
import { act, tick, restore } from '../../src/shop.js'
import assert from 'node:assert/strict'
import test from 'node:test'
function delegate(s) {
  act(s, '店员奶糖', 0)
}
test('分工默认只收尾，接手后走到鲜奶与糖泵，手压和读签按量收款', () => {
  for (const installed of [false, true]) {
    let s = handover(installed)
    tick(s, 4)
    assert.equal(s.staff.task, '候单')
    delegate(s)
    let visits = []
    for (let t = 0; t < 220 && s.staff.served < 2; t++) {
      const { milk } = s.kitchen,
        { left } = s.syrup
      tick(s, 0.1)
      if (milk !== s.kitchen.milk || left !== s.syrup.left) {
        const w = s.staff
        assert.ok(w.back)
        assert.equal(w.z, 2.24)
        assert.equal(w.x, milk !== s.kitchen.milk ? 0.86 : 0.21)
        visits.push(w.target)
        if (visits.length === 1) s = restore(JSON.parse(JSON.stringify(s)))
      }
    }
    assert.deepEqual(
      visits,
      installed
        ? ['鲜奶', '读签头', '鲜奶', '读签头']
        : ['鲜奶', '糖泵', '鲜奶', '糖泵', '糖泵'],
    )
    assert.equal(s.staff.served, 2)
    assert.equal(s.ledger.flows.售茶, 1900)
    assert.equal(s.kitchen.milk, 520)
    assert.equal(s.syrup.left, 17)
    assert.equal(s.ledger.flows.工资, -2400)
  }
})
test('未开奶先提醒，缺料不抢杯，改分工只影响下一趟', () => {
  const s = handover(false, false)
  delegate(s)
  tick(s, 5)
  assert.match(s.staff.task, /开盒奶/)
  assert.ok(s.slots[8])
  act(s, '鲜奶', 0)
  tick(s, 2.8)
  assert.ok(s.staff.hands[1])
  delegate(s)
  tick(s, 10)
  assert.equal(s.staff.served, 1)
  assert.equal(s.slots[9].milk, undefined)
})
test('最后一泵只够半份，先放回原杯，换瓶接着做', () => {
  const s = handover()
  act(s, 8, 1)
  s.syrup.left = 1
  delegate(s)
  tick(s, 10)
  assert.equal(s.staff.served, 0)
  assert.match(s.staff.task, /换糖瓶/)
  const c = s.slots.find((c) => c?.label.n === 4)
  assert.equal(c.sugar, 1)
  assert.equal(c.milk, 130)
  for (const id of ['糖瓶架', '糖泵', '糖瓶架']) act(s, id, 0)
  tick(s, 12)
  assert.equal(s.staff.served, 1)
  assert.equal(s.syrup.left, 19)
  assert.equal(s.kitchen.milk, 650)
  assert.equal(s.ledger.flows.糖浆, -20)
})
test('不接封死的半成品、缺珍珠或糖已过量的杯', () => {
  const s = handover()
  s.slots[8].lid = true
  delete s.slots[9].pearls
  delegate(s)
  tick(s, 5)
  s.slots[8].lid = false
  s.slots[8].sugar = 2
  tick(s, 5)
  assert.equal(s.staff.task, '候单')
  assert.equal(s.syrup.left, 20)
  assert.equal(s.kitchen.milk, 780)
})
test('右键托付开盒，带杯到柜，左手开奶右手加奶，续档只付一次', () => {
  let s = handover(false, false)
  act(s, '店员奶糖', 1)
  for (let i = 0; i < 80 && !s.kitchen.milk; i++) tick(s, 0.1)
  assert.equal(s.staff.task, '开鲜奶')
  assert.equal(s.staff.x, 0.86)
  assert.equal(s.staff.z, 2.24)
  assert.equal(s.staff.hand, 0)
  assert.ok(s.staff.hands[1].tea)
  assert.equal(s.kitchen.milk, 780)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 18)
  assert.equal(s.staff.served, 2)
  assert.equal(s.kitchen.milk, 520)
  assert.equal(s.dairy.shelf.length, 2)
  assert.equal(s.ledger.flows.鲜奶, -600)
})
test('柜前有人先开盒或撤回授权，不重复动库存', () => {
  for (const preempt of [true, false]) {
    const s = handover(false, false)
    act(s, '店员奶糖', 1)
    for (let i = 0; i < 80 && s.staff.task !== '开鲜奶'; i++) tick(s, 0.1)
    assert.equal(s.staff.task, '开鲜奶')
    if (preempt) act(s, '鲜奶', 0)
    else act(s, '店员奶糖', 1)
    tick(s, 20)
    assert.equal(s.dairy.shelf.length, preempt ? 2 : 3)
    assert.equal(s.staff.served, preempt ? 2 : 0)
  }
})
test('过期盒、缺糖、错杯或空奶架都不提前扣开盒钱', () => {
  for (const change of [
    (s) => (s.dairy.shelf[0].through = 0),
    (s) => (s.syrup.left = s.syrup.full = 0),
    (s) => (s.slots[8].lid = s.slots[9].lid = true),
    (s) => (s.dairy.shelf = []),
  ]) {
    const s = handover(false, false)
    change(s)
    act(s, '店员奶糖', 1)
    tick(s, 10)
    assert.equal(s.kitchen.milk, 0)
    assert.equal(s.ledger.flows.鲜奶, undefined)
    assert.ok(s.slots[8] && s.slots[9])
  }
})
test('双杯已在手时最后一份奶被玩家用掉，先落一杯再开盒', () => {
  const s = handover()
  for (let i = 0; i < 3; i++) act(s, '接杯区域', 0)
  act(s, '店员奶糖', 1)
  s.kitchen.milk = 260
  for (let i = 0; i < 60 && !s.staff.hands.every(Boolean); i++) tick(s, 0.1)
  assert.ok(s.staff.hands.every(Boolean))
  for (const h of [0, 1]) {
    act(s, '取杯', h)
    act(s, '鲜奶', h)
  }
  assert.equal(s.kitchen.milk, 0)
  const seen = new Set()
  for (let i = 0; i < 250; i++) {
    tick(s, 0.1)
    seen.add(s.staff.task)
  }
  assert.ok(seen.has('腾手开奶'))
  assert.equal(s.staff.served, 2)
  assert.equal(s.kitchen.milk, 520)
  assert.equal(s.ledger.flows.鲜奶, -1200)
})
