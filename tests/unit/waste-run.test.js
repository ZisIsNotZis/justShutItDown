import test from 'node:test'
import assert from 'node:assert/strict'
import { missedBags } from '../../tools/waste-fixture.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { guide } from '../../src/guide.js'
import { ruinedBag } from '../../src/cup-waste.js'
import { wasteTransfer } from '../../src/transfer.js'

test('双袋核单已退，双手回收，读档后逐张补签，清洗后重新装杯', () => {
  let s = missedBags()
  for (const [h, key] of ['甲位', '乙位'].entries()) {
    assert.equal(guide(s)[0], key)
    act(s, key, h)
  }
  assert.match(guide(s)[1], /左右键/)
  for (let n = 4; n >= 0; n--) {
    for (const h of [0, 1]) {
      const id = '清废袋' + n
      const drop = wasteTransfer(id, h, s.hands[h])
      act(s, id, h)
      if (n) assert.equal(drop().label.n, n + 4 * h)
      else assert.equal(drop, undefined)
      tick(s, 0.16)
    }
    if (n === 3) s = restore(JSON.parse(JSON.stringify(s)))
  }
  assert.deepEqual(s.hands, [null, null])
  assert.deepEqual(s.clean.hands, [true, true])
  assert.equal(s.ledger.flows.打包袋, -50)
  assert.equal(s.ledger.cupWaste.filled, 8)
  assert.equal(s.ledger.wasteTea, 2400)
  assert.deepEqual(
    s.printer.roll.slice(-8).map((l) => l.n),
    [4, 8, 3, 7, 2, 6, 1, 5],
  )
  assert.equal(new Set(s.printer.roll.map((l) => l.n)).size, 100)
  for (const h of [0, 1]) {
    assert.equal(guide(s)[0], '清洗站')
    act(s, '清洗站', h)
  }
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  assert.equal(s.hands[0].label.n, 9)
})
test('旧请求、混有可用杯、只有废签或没有拿袋都不能连续清袋', () => {
  const s = room(missedBags())
  act(s, '甲位', 0)
  const bag = s.hands[0]
  const discard = () => command(s, 0, { id: '清废袋4', h: 0 })
  assert.match(discard(), /太远/)
  s.positions[0].x = -3.97
  const c = bag.cups[0]
  c.until = s.time + 20
  const drop = wasteTransfer('清废袋4', 0, bag)
  for (const expiredLabel of [false, true]) {
    c.label.void = expiredLabel
    assert.ok(!ruinedBag(s, bag))
    discard()
    assert.equal(bag.cups.length, 4)
    assert.equal(drop(), undefined)
  }
  c.stale = true
  discard()
  discard()
  assert.equal(bag.cups.length, 3)
  assert.equal(s.ledger.cupWaste.filled, 1)
  act(s, '清废袋0', 0)
  assert.equal(s.hands[0], bag)
  act(s, '取杯', 1)
  const held = s.hands[1]
  assert.ok(held)
  act(s, '清废袋1', 1)
  assert.equal(s.hands[1], held)
})

import { earned } from '../../tools/sim/simulate-office.mjs'
import { line } from '../../tools/sim/simulate-line.mjs'
for (const packets of [0, 5])
  test(`第六天茶架剩${packets}包，整袋报废补签后仍能交足百杯并闭店`, () => {
    const start = earned()
    start.leaves.packets = packets
    const s = missedBags(start)
    const id = s.book.queue[0].id
    for (const [i, k] of ['甲位', '乙位'].entries()) act(s, k, i)
    for (let n = 4; n >= 0; n--)
      for (const h of [0, 1]) {
        act(s, '清废袋' + n, h)
        tick(s, 0.16)
      }
    for (const h of [0, 1]) act(s, '清洗站', h)
    if (!packets) act(s, '订茶', 0)
    line({ s, rolling: true, reach: 1 })
    assert.equal(s.phase, 'closed')
    assert.equal(s.ledger.groups[id].paid, 100)
    assert.equal(s.ledger.groups[id].bags, 25)
    assert.equal(s.ledger.flows.售茶, 70000)
    assert.equal(s.ledger.cupWaste.filled, 8)
    assert.equal(s.printer.roll.length, 0)
  })
