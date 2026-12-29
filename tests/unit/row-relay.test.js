import {
  ticketLocations,
  finderLine,
  reconcileTickets,
} from '../../src/order-finder.js'
import { nearDeadline, recordDeadline } from '../../src/deadline-readings.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { rowRelay } from '../../tools/row-relay.mjs'
import { act, tick } from '../../src/shop.js'
import { asSeat, room } from '../../src/coop.js'
import { handoffs } from '../../src/handoff.js'
import { expire } from '../../src/labels.js'
import { cup } from '../../src/prep.js'

function transfer(s, seat, h, receive = 1 - h) {
  const p = handoffs(s, () => true)
  const item = (seat ? s.partner : s).hands[h]
  assert.equal(p.use(seat, h), '')
  const offer = p.view(1 - seat)
  assert.ok(offer.name)
  assert.match(p.use(1 - seat, receive, offer.seq), /接到/)
  assert.equal((seat ? s : s.partner).hands[receive], item)
  assert.equal((seat ? s.partner : s).hands[h], null)
  assert.match(p.use(1 - seat, receive, offer.seq), /取消/)
  return offer.name
}

test('百杯混单隔号取签，排两杯后跨席交接，余签和预付散杯退回只结一次', () => {
  let s = rowRelay()
  for (const pad of [3, 4]) act(s, '排签' + pad, 1)
  assert.equal(s.ledger.cupSupply.cents, 60)
  assert.match(transfer(s, 0, 0), /#1 杯签 5、7、9 · 3 张/)
  assert.match(transfer(s, 0, 1), /空杯 3 只 · 预付 1 只/)
  s = room(JSON.parse(JSON.stringify(s)))
  asSeat(s, 1, () => {
    act(s, '排签8', 0)
    act(s, '排签9', 0)
    act(s, '五连杯', 0)
    act(s, '标签机', 1)
  })
  assert.deepEqual(
    [3, 4, 8, 9].map((i) => s.slots[i].label.n),
    [1, 3, 5, 7],
  )
  const remaining = s.printer.roll.map((l) => l.n)
  assert.equal(remaining[0], 9)
  assert.equal(remaining.length, 96)
  assert.equal(new Set([...remaining, 1, 3, 5, 7]).size, 100)
  assert.equal(s.ledger.cupSupply.cents, 30)
  assert.equal(s.cupStock, 0)
  assert.equal(s.looseCups.left, 9)
  assert.deepEqual(s.partner.hands, [null, null])
})

test('已取走的连签由接手者持有，撤单和旧确认不会复制标签', () => {
  const s = rowRelay()
  transfer(s, 0, 0)
  expire(s, 1)
  assert.ok(s.partner.hands[1].strip.every((l) => l.void))
  assert.match(handoffs(s, () => true).use(1, 1), /标签机/)
  asSeat(s, 1, () => act(s, '标签机', 1))
  assert.equal(s.printer.roll.length, 0)
  assert.equal(s.partner.hands[1], null)
})

test('交接过程中改签、调换次序、踩污、手脏、收回、掉线和超时均撤销', () => {
  for (const change of [
    (s, c) => c.strip.reverse(),
    (s, c) => (c.strip[1].scuffed = true),
    (s, c) => (c.strip[1].void = true),
    (s, c) => (s.book.queue[0].items[0].sugar = 2),
    (s) => (s.clean.hands[0] = true),
    (s, c, p) => p.use(0, 0),
    (s, c, p) => p.cancel(),
    (s) => tick(s, 6.1),
  ]) {
    const s = rowRelay(),
      c = s.hands[0],
      p = handoffs(s, () => true)
    p.use(0, 0)
    const { seq } = p.view(1)
    change(s, c, p)
    assert.match(p.use(1, 1, seq), /取消/)
    assert.equal(s.hands[0], c)
    assert.equal(s.partner.hands[1], null)
  }
})

test('杯盖边扣边递，不可用减少前的确认接走剩盖，跨手封完后原样退架', () => {
  const s = rowRelay()
  act(s, '标签机', 0)
  act(s, '五连杯', 1)
  assert.equal(s.cupStock, 3)
  assert.equal(s.ledger.cupSupply.cents, 0)
  act(s, '封杯', 0)
  for (const i of [3, 4]) s.slots[i] = { ...cup(), tea: 380, until: 120 }
  const p = handoffs(s, () => true)
  p.use(0, 0)
  const { seq } = p.view(1)
  act(s, 3, 0)
  assert.match(p.use(1, 1, seq), /取消/)
  assert.match(transfer(s, 0, 0), /杯盖 4 只/)
  asSeat(s, 1, () => {
    act(s, 4, 1)
    assert.equal(s.hands[1].count, 3)
    assert.match(act(s, '封杯', 1), /退回 3/)
  })
  assert.ok(s.slots[3].lid && s.slots[4].lid)
})

test('联动手环只读佩戴席位的露签，递接、贴杯、上秤、入袋和撤单前按实际位置更新', () => {
  const s = rowRelay(true)
  const order = s.book.queue[0]
  const id = order.id
  assert.match(finderLine(s, id), /1号位左手签 1、3、5、7、9/)
  transfer(s, 0, 0)
  transfer(s, 0, 1)
  asSeat(s, 1, () => {
    assert.match(finderLine(s, id, 1), /2号位右手签 1、3、5、7、9/)
    act(s, '排签8', 0)
    act(s, '排签9', 0)
    act(s, '五连杯', 0)
    act(s, 8, 0)
    assert.match(reconcileTickets(s, id, 1), /2号位左手杯 1 号/)
  })
  const read = () => ticketLocations(s, id)
  assert.equal(read().get(1).place, '2号位左手杯')
  assert.equal(read().get(3).place, '右秤')
  assert.equal(read().get(5).place, '2号位右手签')
  const cup = s.partner.hands[0]
  s.partner.hands[0] = { tool: '打包袋', cups: [cup] }
  assert.ok(!read().has(1))
  s.partner.hands[0] = cup
  const strip = s.partner.hands[1].strip
  strip[0].scuffed = true
  assert.ok(!read().has(5))
  strip[0].scuffed = false
  s.printer.roll.push({ ...strip[0] })
  assert.equal(read().get(5).place, '重号待核')
  s.printer.roll.pop()
  order.due = s.time + 30
  const countdown = nearDeadline(s, id)
  assert.match(countdown, /2号位右手签 3/)
  assert.match(countdown, /2号位左手杯 1/)
  asSeat(s, 1, () => assert.equal(nearDeadline(s, id, 1), countdown))
  recordDeadline(s, order)
  assert.equal(s.ledger.deadlineReadings.places['2号位右手签'], 3)
  assert.equal(s.ledger.deadlineReadings.total, 100)
  assert.equal(s.ledger.deadlineReadings.places.未读到, undefined)
  s.bands.pop()
  assert.ok(!read().has(1))
  asSeat(s, 1, () => assert.ok(!ticketLocations(s, id, 1).has(5)))
  transfer(s, 1, 1)
  assert.equal(read().get(5).place, '1号位左手签')
  s.rushPrinter = false
  assert.ok(!read().has(5))
})
