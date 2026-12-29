import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { guestCall, expressNumber, callCaption } from '../../src/guest-call.js'
import { line } from '../../src/guests.js'

function two() {
  const s = fresh()
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  tick(s, 56)
  s.hands[0] = {
    tea: 300,
    ice: true,
    fruit: true,
    hits: 4,
    lid: true,
    until: 200,
  }
  act(s, '标签机', 0)
  return s
}
test('队后保安先催，照杯号递出餐口，叫号不改变排队或评价时钟', () => {
  const s = two()
  const message = callCaption(guestCall(s))
  assert.match(message, /#2 小区保安.*走出餐口.*38秒/)
  assert.equal(
    callCaption(guestCall(restore(JSON.parse(JSON.stringify(s))))),
    message,
  )
  assert.equal(line(s)[0].id, 1)
  assert.match(act(s, '窗口', 0), /排头是 #1/)
  assert.equal(expressNumber(s), 2)
  const slow = structuredClone(s)
  act(s, '出餐', 0)
  assert.equal(s.book.reviews[0].kind, '好评')
  assert.equal(guestCall(s), undefined)
  assert.equal(expressNumber(s), undefined)
  tick(slow, 16)
  assert.equal(guestCall(slow), undefined)
  assert.equal(expressNumber(slow), 2)
  act(slow, '出餐', 0)
  assert.equal(slow.book.reviews[0].kind, '久等')
})
test('同一杯随排头离开改走窗口，最后十秒再提醒，到期无残留', () => {
  const s = two()
  s.hands[1] = {
    tea: 300,
    ice: true,
    fruit: true,
    hits: 4,
    lid: true,
    until: 200,
  }
  act(s, '标签机', 1)
  act(s, '窗口', 1)
  assert.equal(guestCall(s).index, 0)
  assert.equal(expressNumber(s, guestCall(s)), undefined)
  tick(s, 28)
  assert.ok(guestCall(s).urgent)
  assert.equal(guestCall(s).seconds, 10)
  tick(s, 10)
  assert.equal(guestCall(s), undefined)
  assert.equal(s.ledger.missed, 1)
})
test('预订从到店才算，骑手到场后按袋内实物催吸管和封签，及时核单不催', () => {
  const s = fresh()
  const o = {
    id: 7,
    guest: '早班',
    qty: 1,
    left: 1,
    start: 0,
    pickupAt: 60,
    due: 100,
  }
  s.book.queue = [o]
  s.time = 60
  assert.equal(guestCall(s), undefined)
  s.time = 84
  assert.equal(guestCall(s).index, 0)
  delete o.pickupAt
  Object.assign(o, { riderAt: 70, straws: 1, sealRequired: true })
  s.time = 60
  assert.equal(guestCall(s), undefined)
  s.time = 70
  assert.equal(guestCall(s).index, -1)
  const bag = (s.bays.甲位 = { cups: [{ label: { id: 7 } }], placed: 70 })
  assert.equal(guestCall(s).where, '甲位补1支吸管')
  bag.straws = 1
  assert.equal(guestCall(s).where, '甲位压封签')
  bag.sealed = true
  assert.equal(guestCall(s), undefined)
})
