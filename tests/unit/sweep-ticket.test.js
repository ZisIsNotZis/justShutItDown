import test from 'node:test'
import assert from 'node:assert/strict'
import { room, command } from '../../src/coop.js'
import { act, tick } from '../../src/shop.js'
import { milkTicket } from '../../src/milk-meter.js'
import { iceTicket } from '../../src/ice-doser.js'
import { handover } from '../../tools/mixed-sugar.mjs'
function loaded() {
  const s = room(handover())
  s.positions[0].x = 0.8
  act(s, '定量奶壶', 0)
  act(s, '鲜奶', 0)
  return s
}
test('奶冰核对同一张未交签，糖、冰、双份珍珠和杯号变化都能识别', () => {
  const s = loaded(),
    c = s.slots[8]
  assert.ok(milkTicket(s, c))
  assert.equal(milkTicket(s, c), iceTicket(s, c))
  for (const change of [
    { void: true },
    { ice: false },
    { sugar: 2 },
    { extraPearls: true },
    { drink: 'boba' },
    { n: 4 },
    { id: -3 },
  ]) {
    const bad = { ...c, label: { ...c.label, ...change } }
    assert.equal(iceTicket(s, bad), undefined)
    assert.equal(milkTicket(s, bad), undefined)
  }
  for (const bad of [
    { lid: true },
    { milk: 130 },
    { until: s.time },
    { stale: true },
    { tainted: true },
    { tea: 330 },
    { label: null },
  ]) {
    assert.equal(milkTicket(s, { ...c, ...bad }), undefined)
  }
  s.book.queue[1].items[2].done = true
  assert.equal(milkTicket(s, c), undefined)
})
test('延迟扫奶复查壶次与签号，另一手已落冰仍能加奶，重发不再扣料', () => {
  const s = loaded(),
    c = s.slots[8]
  const packet = {
    id: 8,
    h: 0,
    milkPass: milkTicket(s, c),
    milkLoad: s.meter.load,
    expectedTool: '定量奶壶',
  }
  const previous = c.label
  c.label = s.slots[9].label
  assert.match(command(s, 0, packet), /有变/)
  c.label = previous
  act(s, '清洗站', 0)
  tick(s, 2.1)
  act(s, '定量奶壶', 0)
  act(s, '鲜奶', 0)
  assert.match(command(s, 0, packet), /重新装料/)
  assert.equal(s.hands[0].count, 1)
  c.ice = true
  packet.milkLoad = s.meter.load
  command(s, 0, packet)
  assert.equal(c.milk, 130)
  assert.match(command(s, 0, packet), /有变/)
  assert.equal(s.hands[0].count, 0)
  assert.equal(s.ledger.wasteMilk, 130)
})

import { fruitTicket } from '../../src/sweep-ticket.js'
test('瓜盆按签扫过混单，拒绝错签、重复落料，先用早到期的瓜', () => {
  const s = room(handover())
  s.positions[0].x = 0.8
  s.melon = 3
  s.fruitDates = [121, 139, 155]
  act(s, '瓜盆', 0)
  const c = s.slots[8]
  assert.equal(fruitTicket(s, c), undefined)
  c.label = { id: s.book.queue[1].id, n: 2, ...s.book.queue[1].items[1] }
  const packet = {
    id: 8,
    h: 0,
    expectedTool: '瓜盆',
    melonPass: fruitTicket(s, c),
  }
  assert.ok(packet.melonPass)
  c.label.void = true
  assert.match(command(s, 0, packet), /有变/)
  c.label.void = false
  command(s, 0, packet)
  assert.ok(c.fruit)
  assert.equal(c.until, 121)
  assert.match(command(s, 0, packet), /有变/)
  assert.deepEqual(s.hands[0].dates, [139, 155])
})
