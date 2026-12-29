import test from 'node:test'
import assert from 'node:assert/strict'
import { receivingPair } from '../../tools/pearl-velvet.mjs'
import { mixReceiver } from '../../src/mix-receiver.js'
import { iceTicket } from '../../src/ice-doser.js'
import { fruitTicket, sweepTicket } from '../../src/sweep-ticket.js'
import { milkTicket } from '../../src/milk-meter.js'
import { pearlNeed } from '../../src/pearl-pass.js'
import { teaDemandMl } from '../../src/tea-plan.js'
import { act, tick, restore } from '../../src/shop.js'
import { room, command, asSeat } from '../../src/coop.js'

test('相同双珠绵瓜逆序排杯，原签留给缸内料，另一杯照常扫基底', () => {
  const s = room(JSON.parse(JSON.stringify(receivingPair())))
  const [next, receiver] = s.slots.slice(8, 10)
  assert.equal(mixReceiver(s), receiver)
  assert.equal(teaDemandMl(s), 85)
  for (const check of [milkTicket, fruitTicket, iceTicket]) {
    assert.equal(check(s, receiver), undefined)
    assert.ok(check(s, next))
  }
  assert.equal(pearlNeed(s, next), 0)
  assert.equal(pearlNeed(s, receiver), 2)
  act(s, 9, 0)
  asSeat(s, 1, () => assert.equal(mixReceiver(s), receiver))
  tick(s, 4)
  act(s, '搅拌机', 0)
  tick(s, 1)
  assert.equal(receiver.blended, true)
  assert.equal(s.blender.source, undefined)
  assert.equal(teaDemandMl(s), 85)
})
test('缸内料过期、弃料或杯签撤销后，迟到的铺珠指令不扣库存', () => {
  for (const change of [
    (s) => (s.blender.mix.until = s.time),
    (s) => (s.slots[9].label.void = true),
    (s) => {
      tick(s, 4)
      act(s, '冲洗搅拌机', 1)
      assert.equal(s.blender.source, undefined)
    },
  ]) {
    const s = room(receivingPair())
    s.positions[0].x = 1
    const c = s.slots[9]
    const packet = {
      id: 9,
      h: 0,
      expectedTool: '端珠盒',
      pearlPass: sweepTicket(s, c),
      pearlNeed: pearlNeed(s, c),
    }
    assert.equal(packet.pearlNeed, 2)
    change(s)
    act(s, '端珠盒', 0)
    assert.match(command(s, 0, packet), /重新扫杯/)
    assert.equal(s.kitchen.tray.left, 2)
  }
})
test('铺好双珠再接料、封盖出杯，读档不重复扣料', () => {
  let s = receivingPair()
  act(s, '端珠盒', 0)
  for (let remaining of [2, 1]) {
    assert.equal(pearlNeed(s, s.slots[9]), remaining)
    act(s, 9, 0)
    tick(s, 0.75)
    s = restore(JSON.parse(JSON.stringify(s)))
  }
  act(s, '端珠盒', 0)
  act(s, 9, 0)
  tick(s, 3)
  act(s, '搅拌机', 0)
  tick(s, 1)
  assert.equal(s.hands[0].pearls, 2)
  act(s, '封杯', 0)
  act(s, '出餐', 0)
  assert.equal(s.ledger.flows.售茶, 1500)
  assert.equal(s.kitchen.tray.left, 0)
  assert.equal(s.kitchen.pot.left, 4)
})

import { guide } from '../../src/guide.js'
test('教学认原签，另一杯先拿在手上也能指向正确的接料杯', () => {
  const s = receivingPair()
  assert.equal(guide(s)[0], 9)
  tick(s, 4)
  assert.equal(guide(s)[0], 9)
  act(s, 8, 0)
  assert.equal(guide(s)[0], 9)
  act(s, 9, 1)
  const [pad, note] = guide(s)
  assert.match(note, /左键.*寄放/)
  act(s, pad, 0)
  assert.match(guide(s)[1], /右键.*铺两勺/)
  act(s, pad, 0)
  ;[s.hands[0], s.hands[1]] = [s.hands[1], s.hands[0]]
  assert.match(guide(s)[1], /右键.*寄放/)
})
