import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reservations, replay } from '../../tools/mixed-opening.mjs'
import { pairAdvice, pairContext } from '../../src/crew-guide.js'
import { prompt } from '../../tools/sim/simulate-pair-opening.mjs'
import { command, room } from '../../src/coop.js'
import { tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
const next = (s, early = true) => prompt(s, 1, true, true, false, early)[0]
test('年会百杯在印，二号位从混单内页看出缺奶和干珠，收货后重算，读档或重复点击不多付', () => {
  let s = reservations()
  assert.equal(prompt(s, 0, true, true)[0], '标签机')
  assert.equal(next(s, false), '标签机')
  const before = s.money
  for (const [id, x] of [
    ['收奶', -1.52],
    ['奶架', 0.86],
    ['订奶', 0.205],
    ['订干珠', 2.25],
  ]) {
    s.positions[1] = { x, z: 2.2, yaw: Math.PI }
    assert.equal(next(s), id)
    command(s, 1, { id, h: 0 })
    if (id.startsWith('订')) command(s, 1, { id, h: 0 })
    s = room(JSON.parse(JSON.stringify(s)))
  }
  assert.equal(s.money, before - 15)
  assert.equal(next(s), '标签机')
  assert.equal(s.dairy.shelf.length, 1)
})
test('过期、手脏、满柜、远期和已完成的口味不能误派收奶或预购', () => {
  const s = reservations()
  s.dairy.dock[0].through = s.day - 1
  assert.match(prompt(s, 1, true, true)[1], /过期/)
  s.partner.dirty[0] = true
  assert.notEqual(next(s), '收奶')
  s.partner.dirty[0] = false
  s.dairy.dock[0].through = s.day + 1
  s.dairy.shelf = Array.from({ length: 3 }, () => ({
    through: s.day + 1,
    small: true,
  }))
  assert.notEqual(next(s), '收奶')
  s.dairy.shelf = []
  for (const o of s.book.queue)
    if (o.items)
      for (const i of o.items)
        if (['latte', 'boba'].includes(i.drink)) i.done = true
  assert.equal(next(s), '标签机')
  for (const o of s.book.queue)
    if (o.items) {
      o.pickupAt = s.time + 210
      for (const i of o.items) i.done = false
    }
  assert.equal(next(s), '标签机')
})
test('定量阀接着混单第一杯时只让前档起第二杯。手动阀、污杯或搭档没空均不抢签', () => {
  const s = reservations()
  tick(s, 18)
  const label = s.printer.roll.splice(100, 1)[0]
  s.slots[1] = {
    ...cup(),
    label,
    fruit: true,
    hits: 4,
    until: s.time + 155,
    tea: 50,
  }
  s.open = true
  const pair = () => pairContext(s, 0, true)
  assert.equal(pair().label.n, 2)
  assert.equal(prompt(s, 0, true, true)[0], '取杯')
  assert.equal(next(s), '茶阀')
  s.partner.hands[0] = cup()
  assert.ok(!pair().parallel)
  s.partner.hands[0] = null
  s.slots[1].tainted = true
  assert.ok(!pair().parallel)
  s.slots[1].tainted = false
  s.auto = false
  assert.ok(!pair().parallel)
})
test('三张混合预约后接年会，保住首两张和百杯，出品无误', () => {
  const r = replay(0.45, false)
  assert.deepEqual(r.short.slice(0, 2), [0, 0])
  assert.ok(r.missed < 13)
  assert.equal(r.errors + r.party, 0)
})
test('上次缺料留下半锅档，补齐水和干珠再按本单剩余勺数切整锅', () => {
  const s = reservations()
  const head = s.book.queue[0]
  for (const line of head.items.slice(0, 4)) line.drink = 'boba'
  s.halfPot = true
  s.dry.count = 2
  const start = () =>
    pairAdvice(s, pairContext(s, 1, true), ['珍珠锅', '开锅'])[0]
  assert.equal(start(), '珍珠份量')
  s.dry.count = 1
  assert.equal(start(), '珍珠锅')
  s.dry.count = 2
  s.boiler.litres = 1
  assert.equal(start(), '珍珠锅')
  s.boiler.litres = 2
  head.items[0].done = true
  assert.equal(start(), '珍珠锅')
})
