import test from 'node:test'
import assert from 'node:assert/strict'
import {
  classOrder,
  sportsMorning,
  runSports,
  startShift,
  reload,
} from '../../tools/sim/simulate-sports.mjs'
import { reservations } from '../../src/orders.js'
import { act } from '../../src/shop.js'
import { resetStations } from '../../src/simulate-prep.js'
test('小周四天复购，班群十二杯久等错过运动会，及时交齐次日来二十四杯', () => {
  assert.equal(reservations(classOrder(200)).length, 0)
  const s = sportsMorning()
  const [booking] = reservations(s)
  assert.equal(booking.p.reservedFrom, 5)
  assert.equal(booking.copies, 12)
  startShift(s)
  const copy = reload(s)
  const [o] = copy.book.queue
  assert.match(o.note, /#5 .*运动会/)
  assert.equal(copy.printer.roll.length, 24)
  for (const [i, l] of copy.printer.roll.entries()) {
    assert.equal(!!l.extraPearls, i >= 12)
    assert.equal(l.sugar, i >= 12 ? 2 : 1)
  }
  assert.equal(reservations(copy).length, 0)
})
test('运动会当天开门下架，不跨天补发，不改小周原来的冰摇偏好', () => {
  const s = sportsMorning()
  act(s, '下架boba', 0)
  startShift(s)
  assert.equal(s.book.queue.length, 0)
  act(s, '上架boba', 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 7)
  assert.equal(reservations(s).length, 0)
  assert.equal(s.book.people.一中小周.drink, 'foam')
  startShift(s)
  assert.equal(s.printer.roll.length, 0)
})
test('新档六天逐杯制作，六锅珍珠六袋取走，中途读档，第二桶换小包少剩一升', () => {
  const results = [false, true].map((small) => {
    const s = runSports(small)
    const g = s.ledger.groups[6]
    assert.equal(s.served, 24)
    assert.equal(g.bags, 6)
    assert.equal(s.ledger.flows.售茶, 25200)
    assert.equal(s.ledger.flows.订干珠, -1000)
    assert.equal(s.ledger.flows.鲜奶进货, -2000)
    assert.equal(s.dry.count, 0)
    assert.equal(s.book.people.一中小周.visits, 6)
    assert.equal(s.book.people.一中小周.drink, 'foam')
    assert.match(s.book.reviews[0].reason, /接力队/)
    const tea = s.tea
    act(s, '清锅', 0)
    resetStations(s)
    const msg = act(s, '打烊', 0)
    assert.equal(s.phase, 'closed', msg)
    return { tea, finish: g.last.at, net: s.history[0].net }
  })
  assert.deepEqual(
    results.map((r) => r.tea),
    [1200, 200],
  )
  assert.equal(results[0].finish, results[1].finish)
  assert.equal(results[1].net - results[0].net, 108)
})

test('旧档邀过运动会，新的班群十二杯仍须挣好评才能重新拿到询单', async () => {
  const { earnClass } = await import('../../tools/sim/simulate-foam.mjs')
  const source = earnClass(false)
  source.book.people.一中小周.sportsInvited = true
  assert.equal(reservations(classOrder(200, reload(source))).length, 0)
  const s = classOrder(0, reload(source))
  const [next] = reservations(s)
  assert.equal(next.p.event, '运动会')
  assert.equal(next.p.reservedFrom, 5)
  act(s, '清锅', 0)
  resetStations(s)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  const end = runSports(true, reload(s))
  const [offer] = reservations(end)
  assert.equal(offer.p.event, '校庆')
  assert.equal(offer.p.confirmed, false)
  assert.equal(offer.p.reservedFrom, 6)
  assert.equal(offer.copies * offer.flavours.length, 100)
})
