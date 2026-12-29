import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { schedule } from '../../src/pickup.js'
import { removalDisplay } from '../../src/bag-scale.js'
import { finderLine } from '../../src/order-finder.js'
import { meetingBags } from '../../tools/scale-bag.mjs'

test('先装袋后买秤，抽出时才有减重，修好放回只标实测杯', () => {
  let s = meetingBags()
  act(s, '甲位', 1)
  act(s, '取餐复秤', 0)
  assert.equal(finderLine(s, 1), '找 #1 · 袋内无读数')
  act(s, '抽甲位3', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.match(removalDisplay(s, s.bays.甲位), /4号 轻60g/)
  assert.deepEqual(s.ledger.pullChecks, { count: 1, off: 1 })
  assert.equal(s.ledger.weighing, undefined)
  assert.equal(schedule(s).length, 0)
  tick(s, 4.1)
  assert.equal(removalDisplay(s, s.bays.甲位), undefined)
  for (const id of ['揭盖', '加冰', '封杯', '甲位']) act(s, id, 0)
  assert.equal(finderLine(s, 1), '找 #1 · 甲位4号')
  tick(s, 3.1)
  assert.equal(s.served, 4)
})
test('加茶抵消漏冰的重量，秤无法识别等重错料', () => {
  const s = meetingBags()
  s.hands[1].tea = 360
  act(s, '取餐复秤', 0)
  act(s, '甲位', 1)
  act(s, '抽甲位3', 0)
  assert.deepEqual(s.ledger.pullChecks, { count: 1, off: 0 })
  assert.match(removalDisplay(s, s.bays.甲位), /460g/)
  act(s, '甲位', 1)
  assert.equal(s.hands[1].removed, undefined)
  assert.equal(finderLine(s, 1), '找 #1 · 袋内无读数')
})
test('无秤抽杯不记录，超差杯仅在袋内有有效签时标出', () => {
  const s = meetingBags()
  act(s, '甲位', 1)
  act(s, '抽甲位3', 1)
  assert.equal(s.ledger.pullChecks, undefined)
  act(s, '取餐复秤', 0)
  act(s, '甲位', 1)
  assert.match(finderLine(s, 1), /甲位4!号/)
  s.bays.甲位.cups[3].label.void = true
  assert.equal(finderLine(s, 1), '找 #1 · 袋内无读数')
})
