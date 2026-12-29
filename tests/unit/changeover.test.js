import test from 'node:test'
import assert from 'node:assert/strict'
import { guardCareer } from '../../tools/guard-career.mjs'
import { recipe } from '../../src/drinks.js'
import { openAccount, tomorrow } from '../../tools/account-fixture.mjs'
import { act, tick } from '../../src/shop.js'
import { prepDemand } from '../../src/prep-screen.js'
import { reservations } from '../../src/orders.js'

// Only customer history is under test here. Supply completed drinks and
// let the regular order, label, payment and overnight paths decide the next visit.
function serveShift(s, o) {
  tick(s, o.pickupAt != null ? o.pickupAt - s.time : 1)
  for (let i = 0; i < o.qty; i++) {
    const l = o.items?.[i] ?? o
    const r = recipe(l)
    s.hands[0] = {
      tea: r.tea,
      fruit: r.fruit,
      hits: 4,
      milk: r.milk,
      pearls: r.pearls,
      sugar: l.sugar,
      ice: l.ice,
      lid: true,
      shakes: r.foam ? 8 : 4,
      ...(r.foam ? { foamUntil: s.time + 30 } : {}),
    }
    act(s, '标签机', 0)
    const msg = act(s, '出餐', 0)
    assert.equal(s.hands[0], null, msg)
  }
}

test('保安从散客到三袋好评，第六天交班，第八天按原单续订，个人仍喝瓜茶', () => {
  let s = guardCareer()
  assert.equal(s.day, 6)
  const demand = {
    cups: 8,
    tea: 1580,
    milk: 1040,
    sugar: 8,
    ice: 8,
    pearls: 4,
    fruit: 0,
  }
  assert.deepEqual(prepDemand(s), demand)
  const previous = s.book.reviews.find((r) => r.guest === '小区保安')
  assert.match(previous.reason, /明早交班.*珍珠云顶/)
  let o = openAccount(s)
  assert.equal(o.event, '交班')
  assert.ok(o.note.includes('#' + previous.id + ' '))
  assert.deepEqual(
    o.items.map((i) => i.drink),
    [...Array(4).fill('pearlCloud'), ...Array(4).fill('latte')],
  )
  serveShift(s, o)
  assert.equal(s.ledger.flows.售茶, 8400)
  assert.equal(s.book.people.小区保安.drink, 'melon')
  assert.equal(s.book.people.小区保安.reservedFrom, o.id)
  assert.match(s.book.reviews[0].reason, /第8天/)
  s = tomorrow(s)
  assert.equal(prepDemand(s).cups, 0)
  assert.equal(openAccount(s), undefined)
  s.prepPage = 'tomorrow'
  assert.deepEqual(prepDemand(s), demand)
  s = tomorrow(s)
  const again = openAccount(s)
  assert.ok(again.note.includes('#' + o.id + ' '))
  assert.equal(again.previousWait, 0)
  assert.equal(again.left, 8)
  assert.ok(again.items.every((l) => !l.done))
  serveShift(s, again)
  assert.equal(s.ledger.flows.售茶, 8400)
  assert.equal(s.book.people.小区保安.back, 10)
  assert.match(s.book.reviews[0].reason, /两回都等了0秒/)
})
test('普通云顶先成交，后来上架珍珠款也不替换已约口味；缺货错过轮班不顺延', () => {
  let s = guardCareer('cloud')
  act(s, '上架pearlCloud', 0)
  const o = openAccount(s)
  assert.equal(o.items[0].drink, 'cloud')
  serveShift(s, o)
  assert.equal(s.ledger.flows.售茶, 8000)
  s = tomorrow(tomorrow(s))
  act(s, '下架cloud', 0)
  assert.equal(reservations(s)[0].off, true)
  assert.equal(openAccount(s), undefined)
  act(s, '上架cloud', 0)
  s = tomorrow(s)
  assert.deepEqual(reservations(s), [])
})
test('未开卖云顶只留口信，十二杯失约和交班超时都不续单', () => {
  const plain = guardCareer(null)
  assert.deepEqual(reservations(plain), [])
  assert.match(
    plain.book.reviews.find((r) => r.guest === '小区保安').reason,
    /要是卖云顶/,
  )
  for (const s of [guardCareer(null, true), guardCareer()]) {
    act(s, '上架pearlCloud', 0)
    const o = openAccount(s)
    tick(s, o.due + 1)
    assert.equal(s.book.people.小区保安.streak, 0)
    assert.deepEqual(reservations(s), [])
  }
})
