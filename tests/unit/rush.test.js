import test from 'node:test'
import assert from 'node:assert/strict'
import { sportsMorning, reload } from '../../tools/sim/simulate-sports.mjs'
import { act, tick } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { expire, printTime, rushPrice } from '../../src/labels.js'
function concurrent(upgrade = false) {
  const s = sportsMorning()
  s.book.office = { qty: 100, take: 100 }
  act(s, '上架melon', 0)
  if (upgrade) act(s, '急单先印', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  return s
}
const serials = (s) => s.printer.roll.map((l) => l.id + '/' + l.n).sort()
test('同刻开门，运动会第一签由16.16秒提前到0.16秒，整卷用时与杯号不变', () => {
  const a = concurrent(),
    b = concurrent(true)
  const first = (s) =>
    s.printer.roll.find((l) => l.id === s.book.queue[0].id).at
  assert.ok(Math.abs(first(a) - 16.16) < 1e-9)
  assert.equal(first(b), printTime)
  assert.equal(a.printer.until, b.printer.until)
  assert.deepEqual(serials(a), serials(b))
  assert.deepEqual(
    b.printer.roll.slice(0, 24).map((l) => l.n),
    Array.from({ length: 24 }, (_, i) => i + 1),
  )
})
test('搭档同时购买只扣一次，纸头印到一半不能换，读档后揭签仍优先补印', () => {
  const s = room(concurrent())
  tick(s, 0.4)
  const head = structuredClone(s.printer.roll.slice(0, 3))
  const money = s.money
  s.positions[1].x = -1.7
  for (const seat of [1, 0]) command(s, seat, { id: '急单先印', h: 0 })
  assert.equal(Math.round(s.money * 100), Math.round((money - rushPrice) * 100))
  assert.deepEqual(s.printer.roll.slice(0, 3), head)
  const t = reload(s)
  tick(t, 4)
  act(t, '取杯', 0)
  act(t, '标签机', 0)
  const { id, n } = t.hands[0].label
  assert.equal(id, t.book.queue[0].id)
  act(t, '标签机', 0)
  const next = t.printer.roll.find((l) => l.at >= t.time + printTime - 1e-9)
  assert.equal(next.id, id)
  assert.equal(next.n, n)
  assert.deepEqual(serials(t), serials(s))
})
test('取消印到一半的单，下一单无需空等剩余纸长', () => {
  const s = concurrent()
  tick(s, 0.4)
  expire(s, s.book.queue[1].id)
  assert.equal(s.printer.roll.length, 24)
  assert.equal(s.printer.roll[0].at, s.time + printTime)
  assert.ok(Math.abs(s.printer.until - s.time - 24 * printTime) < 1e-9)
})
