import assert from 'node:assert/strict'
import test from 'node:test'
import { act, tick, restore } from '../../src/shop.js'
import { returnMorning } from '../../tools/return-deal.mjs'
import { clearOldMelons } from '../../src/simulate-prep.js'
import { approachingGuest, guestHistory } from '../../src/orders.js'

function arrive(s) {
  act(s, '接单开关', 0)
  tick(s, s.book.next - s.time - 1)
  assert.equal(approachingGuest(s).guest, '跑团老秦')
  assert.equal(s.ledger.declined, undefined)
  tick(s, 2)
  act(s, '接单开关', 0)
  return s.book.queue[0]
}
test('回头客拒绝涨回原价，不出票、不掉口碑、当天不重复上门', () => {
  const s = restore(JSON.parse(JSON.stringify(returnMorning())))
  const before = s.book.trust
  assert.match(guestHistory(s.book).join(' '), /上回改点西瓜鲜奶茶 ¥10/)
  assert.equal(arrive(s), undefined)
  assert.equal(s.book.trust, before)
  assert.equal(s.printer.roll.length, 0)
  assert.equal(s.ledger.suggestions['latte>pink'].price, 1)
  act(s, '上架latte', 0)
  act(s, '接单开关', 0)
  tick(s, 90)
  assert.ok(s.book.queue.every((o) => o.guest !== '跑团老秦'))
  assert.equal(s.book.people.跑团老秦.visits, 1)
})
test('反复靠让价成交不会擅自替同伴订原价礼单，恢复原款后能带人', () => {
  const s = returnMorning()
  for (let i = 0; i < 2; i++) {
    act(s, '让价latte>pink', 0)
    const o = arrive(s)
    assert.equal(o.qty, 1)
    assert.equal(o.suggestion.discount, 100)
    act(s, '取杯', 0)
    act(s, '标签机', 0)
    Object.assign(s.hands[0], {
      tea: 150,
      lid: true,
      ice: true,
      milk: 130,
      sugar: 1,
      fruit: true,
      hits: 4,
      shakes: 4,
    })
    act(s, '出餐', 0)
    assert.equal(s.ledger.flows.售茶, 1000)
    assert.equal(s.book.people.跑团老秦.reservedFrom, undefined)
    clearOldMelons(s)
    act(s, '打烊', 0)
    act(s, '次日', 0)
    assert.equal(s.phase, 'prep')
  }
  act(s, '上架latte', 0)
  const o = arrive(s)
  assert.equal(o.qty, 2)
  assert.equal(o.drink, 'latte')
  assert.equal(o.sugar, 1)
  assert.equal(o.ice, true)
  assert.equal(o.suggestion, undefined)
})
test('回访改推预算内的雪线，交付前不改偏好，超时后保留原口味并延后再来', () => {
  const s = returnMorning()
  for (const id of ['推荐latte', '推荐latte', '推荐latte']) act(s, id, 0)
  const o = arrive(s)
  assert.equal(o.drink, 'snow')
  assert.equal(o.sugar, 2)
  assert.equal(o.suggestion.discount, undefined)
  tick(s, 100)
  const p = s.book.people.跑团老秦
  assert.equal(p.drink, 'latte')
  assert.equal(p.sugar, 1)
  assert.equal(p.back, s.day + 3)
  assert.equal(p.streak, 0)
})
