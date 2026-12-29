import test from 'node:test'
import assert from 'node:assert/strict'
import { fourRush } from '../../tools/sim/simulate-four-bookings.mjs'
import { guide } from '../../src/guide.js'
import { shareDairy } from '../../src/staff.js'
import { restore } from '../../src/shop.js'
test('四批预订从开早到交齐，保留第十四杯桶尾，换奶换糖，比较分工', () => {
  for (const reach of [0, 0.3, 0.55, 0.72]) {
    const [self, staff, shared] = [false, true, 'shared'].map((mode) =>
      fourRush(mode, reach),
    )
    for (const { s, paid } of [self, staff, shared]) {
      assert.equal(s.served, 16)
      assert.equal(s.staff.packed, 16)
      assert.equal(s.ledger.flows.售茶, 14400)
      assert.equal(s.ledger.flows.糖浆, -160)
      assert.equal(s.kitchen.milk, 260)
      assert.ok(Math.abs(s.tea - 480) < 1e-6)
      assert.equal(s.ledger.meltedCups, undefined)
      assert.deepEqual(
        paid.map((p) => p[0]),
        [4, 8, 12, 16],
      )
    }
    assert.ok(shared.actions < self.actions)
    assert.ok(shared.actions > staff.actions)
    assert.ok(shared.paid.at(-1)[1] < staff.paid.at(-1)[1])
  }
})
test('仅在连续跟单且有人等接时提示分担，余量仅够一杯或暂停时不催玩家', () => {
  let saved
  fourRush('shared', 0.55, (s) => {
    saved ??= structuredClone(s)
  })
  const s = restore(saved),
    c = s.hands[0],
    o = s.book.queue[0]
  assert.equal(guide(s)[0], 9)
  assert.equal(guide(s, undefined, undefined, true)[0], '鲜奶')
  assert.equal(shareDairy(s, c, o), '鲜奶')
  s.staff.active = false
  assert.ok(!shareDairy(s, c, o))
  s.staff.active = true
  s.kitchen.milk = 130
  assert.ok(!shareDairy(s, c, o))
  s.kitchen.milk = 390
  s.syrup.left = 1
  assert.ok(!shareDairy(s, c, o))
  s.syrup.left = 4
  s.slots[8] = null
  assert.ok(!shareDairy(s, c, o))
})

test('玩家补位留足同排全糖杯，柜台读签头能补时不再提示逐泵', () => {
  let saved
  fourRush('shared', 0.55, (s) => (saved ??= structuredClone(s)))
  const s = restore(saved),
    c = s.hands[0],
    o = s.book.queue[0]
  o.sugar = c.label.sugar = s.slots[8].label.sugar = 2
  s.syrup.left = 3
  assert.ok(!shareDairy(s, c, o))
  s.syrup.left = 4
  assert.equal(shareDairy(s, c, o), '鲜奶')
  c.milk = 130
  s.syrup.reader = true
  assert.equal(guide(s, undefined, undefined, true)[0], '读签头')
  s.syrup.reader = false
  assert.equal(guide(s, undefined, undefined, true)[0], '糖泵')
})
