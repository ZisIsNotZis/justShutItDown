import test from 'node:test'
import assert from 'node:assert/strict'
import { latePickup } from '../../tools/sim/simulate-ice-window.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { canFinish, canStage } from '../../src/staff.js'
import { focusTicket, guide } from '../../src/guide.js'
import { heldCupHints } from '../../src/held-cups.js'
import { iceDelay } from '../../src/pickup.js'
test('第四笔预订先留杯，读档后阿满在合适时机加冰，核单后四杯仍有冰', () => {
  let s = latePickup()
  const o = s.book.queue.at(-1)
  assert.equal(o.pickupAt, 150)
  assert.equal(canStage(s, s.slots[8], o), true)
  assert.equal(canFinish(s, s.slots[8], o), false)
  tick(s, 58)
  assert.match(s.staff.task, /预订先留杯/)
  assert.ok(s.slots.slice(8, 12).every((c) => c && !c.ice))
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 48)
  assert.equal(s.staff.packed, 4)
  for (const c of s.bays.甲位.cups) assert.ok(c.iceAt[0] >= 63)
  tick(s, 43.1)
  assert.equal(s.served, 4)
  assert.equal(s.ledger.meltedCups, undefined)
  assert.equal(s.book.reviews[0].kind, '好评')
})
test('留杯不会占住员工双手和跟单目标，先做更早取的杯子', () => {
  const s = latePickup()
  const early = s.book.queue[0]
  assert.equal(focusTicket(s, true).id, early.id)
  s.slots[12] = { ...s.slots[8], label: s.printer.roll.shift() }
  tick(s, 15)
  assert.equal(s.bays.甲位.cups[0].label.id, early.id)
  assert.ok(s.slots.slice(8, 12).every((c) => c && !c.ice))
})
test('玩家可先寄放也能坚持立即加冰，不替已加冰的杯子重新计时', () => {
  const s = latePickup()
  act(s, '请店员', 0)
  act(s, 8, 0)
  assert.match(heldCupHints(s).lines[0], /59 秒后加冰/)
  assert.match(guide(s, undefined, undefined, true)[1], /留杯/)
  act(s, '加冰', 0)
  assert.ok(s.hands[0].ice)
  assert.equal(iceDelay(s, s.book.queue.at(-1), s.hands[0]), 0)
})
test('不把去冰、雪线、冰沙、泡沫、即将过期的茶底留作普通预订', () => {
  const s = latePickup()
  const o = s.book.queue.at(-1),
    c = s.slots[8]
  for (const drink of ['snow', 'slush', 'foam', 'lemon'])
    assert.equal(iceDelay(s, o, { ...c, label: { ...c.label, drink } }), 0)
  assert.equal(iceDelay(s, o, { ...c, label: { ...c.label, ice: false } }), 0)
  assert.equal(iceDelay(s, o, { ...c, until: 152 }), 0)
})
test('晚单占四垫，剩一垫交接前三单，四笔预订十六杯各在核单结束时交齐', () => {
  const s = latePickup()
  const paid = []
  for (let i = 0; i < 1600 && s.served < 16; i++) {
    // Feed prepared bases through the only free pad. All finishing and
    // bag handling uses the live employee and the two shared pickup bays.
    if (!s.slots[12] && s.printer.roll.length) {
      act(s, '取杯', 0)
      act(s, '标签机', 0)
      assert.ok(s.hands[0].label)
      Object.assign(s.hands[0], {
        tea: 220,
        milk: 130,
        sugar: 1,
        until: s.time + 210,
      })
      act(s, 12, 0)
    }
    if (!s.ice.bin) {
      act(s, '制冰机', 0)
      act(s, '加冰', 0)
    }
    const before = s.served
    tick(s, 0.1)
    if (s.served !== before) paid.push([s.served, Math.round(s.time)])
  }
  assert.deepEqual(paid, [
    [4, 63],
    [8, 93],
    [12, 123],
    [16, 153],
  ])
  assert.equal(s.staff.packed, 16)
  assert.equal(s.ledger.meltedCups, undefined)
  assert.equal(s.book.queue.length, 0)
  assert.ok(s.book.reviews.slice(0, 4).every((r) => r.kind === '好评'))
})
