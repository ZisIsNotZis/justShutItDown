import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { clips, clipId } from '../../src/labels.js'
import { room, command } from '../../src/coop.js'
import { earnParty, rush } from '../../tools/sim/simulate-party.mjs'

function start() {
  const s = earnParty()
  act(s, '上架melon', 0)
  act(s, '上架jasmine', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  return s
}
test('选签不提前取纸，同款西瓜仍按客人分开，退签后照常按期限撕急单', () => {
  const s = start()
  const [urgent, party] = s.book.queue
  assert.equal(clips(s).length, 0)
  assert.match(act(s, '选签' + party.id + '/9', 0), /有变/)
  tick(s, 1.7)
  assert.deepEqual(
    clips(s).map((g) => g.count),
    [1, 4, 4, 1],
  )
  const id = clipId(clips(s)[3].first)
  act(s, id, 1)
  assert.deepEqual(
    s.hands[1].strip.map((l) => l.n),
    [9],
  )
  tick(s, 1)
  act(s, '标签机', 1)
  act(s, '标签机', 0)
  assert.equal(s.hands[0].strip[0].id, urgent.id)
  act(s, id, 1)
  assert.deepEqual(
    s.hands[1].strip.map((l) => l.n),
    [9, 10, 11, 12],
  )
  assert.equal(s.printer.roll.length, 8)
})
test('两人同时点同一张，后到的操作不串单。补印要等出纸，取消不复活', () => {
  const s = room(start())
  tick(s, 3)
  const cmd = (seat, id) => command(s, seat, { h: 0, id })
  const id = clipId(clips(s)[2].first)
  s.positions[1].x = -1.7
  cmd(1, '取杯')
  cmd(1, id)
  assert.equal(s.partner.hands[0].label.n, 5)
  assert.match(cmd(0, id), /有变/)
  assert.equal(s.hands[0], null)
  cmd(0, clipId(clips(s)[2].first))
  assert.deepEqual(
    s.hands[0].strip.map((l) => l.n),
    [6, 7, 8],
  )
  cmd(1, '标签机')
  assert.match(cmd(1, id), /有变/)
  tick(s, 0.17)
  cmd(1, id)
  assert.equal(s.partner.hands[0].label.n, 5)
  tick(s, 390)
  assert.equal(s.partner.hands[0].label.void, true)
  assert.ok(s.hands[0].strip.every((l) => l.void))
  assert.deepEqual(clips(s), [])
  cmd(0, '标签机')
  assert.match(cmd(0, id), /有变/)
  assert.equal(s.printer.roll.length, 0)
})
test('百杯中途取接龙，不必先把接龙每张贴好才能取另一单', () => {
  let s = earnParty()
  act(s, '上架melon', 0)
  act(s, '上架jasmine', 0)
  s.book.visits = 3
  s.book.contracts = 2
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 19)
  const [party, office] = s.book.queue
  assert.equal(office.qty, 100)
  const id = clipId(clips(s).find((g) => g.first.id === office.id).first)
  act(s, id, 0)
  assert.equal(s.hands[0].count, 5)
  assert.ok(s.hands[0].strip.every((l) => l.id === office.id))
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '标签机', 1)
  assert.equal(s.hands[1].strip[0].id, party.id)
  assert.equal(s.printer.roll.length, 102)
})
test('百杯与四场接龙同时出纸，最末一组也能取，重载后每个杯号只有一份', () => {
  const s = rush()
  const list = clips(s)
  assert.equal(list.length, 13)
  assert.equal(
    list.reduce((a, g) => a + g.count, 0),
    148,
  )
  const last = list.at(-1).first
  act(s, clipId(last), 0)
  const t = restore(JSON.parse(JSON.stringify(s)))
  const labels = [...t.printer.roll, ...t.hands[0].strip]
  assert.equal(labels.length, 148)
  assert.equal(new Set(labels.map(clipId)).size, 148)
  assert.equal(t.hands[0].strip[0].id, last.id)
})
