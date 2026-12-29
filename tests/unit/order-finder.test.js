import test from 'node:test'
import assert from 'node:assert/strict'
import {
  orderFinder,
  finderLine,
  padMatches,
  reconcileTickets,
} from '../../src/order-finder.js'
import { act, fresh, tick } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { clips, clipId } from '../../src/labels.js'
import { rush } from '../../tools/sim/simulate-party.mjs'
import { cup } from '../../src/prep.js'

test('按住查单时急单插队，原来的一号键仍指向先到的顾客，已走的不再可选', () => {
  const s = fresh(),
    f = orderFinder()
  act(s, '接单开关', 0)
  assert.equal(f.update(s), undefined)
  assert.deepEqual(f.display(s, true), [])
  act(s, '急单先印', 0)
  assert.deepEqual(f.display(s, true), [1])
  assert.equal(f.choose(s, 1), true)
  assert.match(finderLine(s, f.update(s)), /夹上 0 张 · 待印 1/)
  tick(s, 27)
  assert.deepEqual(f.display(s, true), [2, 1])
  assert.equal(f.update(s), 1)
  f.choose(s, 2)
  assert.equal(f.update(s), 2)
  s.hands[0] = { tea: 300, ice: true, fruit: true, hits: 4, lid: true }
  act(s, '标签机', 0)
  act(s, '出餐', 0)
  assert.equal(f.choose(s, 2), false)
  assert.equal(f.update(s), undefined)
  f.display(s, false)
  assert.deepEqual(f.display(s, true), [1])
  f.choose(s, 1)
  s.day++
  assert.equal(f.update(s), undefined)
})
test('定位只认通电的两排秤和有效签，封盖照样能找，临时垫和阀下不读', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  tick(s, 0.3)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  act(s, 3, 0)
  const c = s.slots[3]
  c.lid = true
  assert.equal(padMatches(s, 3, 1), false)
  s.jug = { scales: true }
  assert.equal(padMatches(s, 3, 1), true)
  assert.equal(finderLine(s, 1), '找 #1 · 黄灯 左1 右0')
  s.slots[3] = null
  for (const i of [1, 13, 12]) {
    s.slots[i] = c
    assert.equal(padMatches(s, i, 1), i === 12)
    s.slots[i] = null
  }
  s.slots[8] = c
  c.label.void = true
  assert.equal(padMatches(s, 8, 1), false)
})
test('148 张签两人各找一单，搭档先撕时旧选签命令无法挪用下一张', () => {
  const s = room(rush())
  s.rushPrinter = true
  const [a, b] = [orderFinder(), orderFinder()]
  const before = JSON.stringify(s)
  for (const f of [a, b]) {
    f.update(s)
    f.display(s, true)
  }
  a.choose(s, 1)
  b.choose(s, 2)
  assert.notEqual(a.update(s), b.update(s))
  assert.equal(JSON.stringify(s), before)
  const first = clips(s).find((l) => l.first.id === a.update(s)).first
  const id = clipId(first, { single: true })
  s.positions[1].x = -1.7
  command(s, 1, { id, h: 0 })
  assert.equal(s.partner.hands[0].strip[0].id, first.id)
  assert.match(command(s, 0, { id, h: 0 }), /有变/)
  assert.equal(s.printer.roll.length, 147)
  assert.equal(s.hands[0], null)
})

test('按口味核对未交签，收过的杯子不再找，双手和未通电杯位不泄露位置', () => {
  const s = fresh()
  const line = { drink: 'latte', ice: true, sugar: 1 }
  const o = {
    id: 9,
    qty: 8,
    left: 6,
    items: Array.from({ length: 8 }, () => ({ ...line })),
    handoffs: [{ numbers: [1, 4] }],
  }
  s.book.queue = [o]
  o.items[2].ice = false
  o.items[2].sugar = 0
  const label = (n) => ({ ...o.items[n - 1], id: 9, n, at: 0 })
  s.printer.roll = [
    label(1),
    label(2),
    { ...label(7), void: true },
    { ...label(8), at: 9 },
  ]
  s.hands[0] = { label: label(3) }
  s.slots[3] = { label: label(5) }
  s.slots[8] = { label: label(6) }
  assert.equal(reconcileTickets(s, 9), '')
  s.rushPrinter = true
  const a = reconcileTickets(s, 9)
  assert.match(a, /未读到 3 号 · 茉莉鲜奶茶 不另加糖去冰/)
  assert.match(a, /未读到 5–7 号/)
  assert.match(a, /签夹 2 号/)
  assert.match(a, /待印 8 号/)
  s.jug = { scales: true }
  const b = reconcileTickets(s, 9)
  assert.match(b, /左秤 5 号/)
  assert.match(b, /右秤 6 号/)
  assert.doesNotMatch(b, /手|1 号|4 号/)
  s.printer.roll.push(label(5))
  assert.match(reconcileTickets(s, 9), /重号待核 5 号/)
  o.legacyPaid = [5]
  assert.doesNotMatch(reconcileTickets(s, 9), /5 号/)
})
