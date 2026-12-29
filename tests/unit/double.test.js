import { guestHistory } from '../../src/orders.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { doubleShift } from '../../tools/sim/simulate-double.mjs'
import { rushPrice } from '../../src/labels.js'
import { teaLitres } from '../../src/tea-stock.js'
import { act } from '../../src/shop.js'
import { reload } from '../../tools/sim/simulate-sports.mjs'

test('先煮珠再取签，运动会和年会同日交齐，急印不缩短本路线', () => {
  const shifts = [doubleShift(false), doubleShift(true)]
  for (const { s } of shifts) {
    const [office, sports] = Object.values(s.ledger.groups)
    assert.equal(office.bags, 25)
    assert.equal(sports.bags, 6)
    assert.ok(sports.last.at < 720)
    assert.ok(office.last.at < 2860)
    assert.equal(s.ledger.missed, 0)
    assert.equal(s.history[0].cups, 124)
    assert.equal(s.history[0].flows.售茶, 95200)
    assert.equal(s.history[0].flows.打包袋, -775)
    assert.equal(s.history[0].flows.茶底, -3500)
    assert.equal(s.ledger.wasteTea, 200)
    assert.equal(s.book.queue.length, 0)
    assert.equal(s.printer.roll.length, 0)
    const next = reload(s)
    act(next, '次日', 0)
    assert.equal(next.day, 7)
    assert.deepEqual(
      next.history.map((d) => d.cups),
      [124, 42, 9, 3, 2, 2],
    )
    const log = guestHistory(next.book)
    assert.ok(log.includes('1杯 → 1杯 → 1杯 → 5杯 → 30杯 → 100杯'))
    assert.ok(log.includes('1杯 → 1杯 → 2杯 → 4杯 → 12杯 → 24杯'))
    assert.equal(teaLitres(next.leaves), 7)
  }
  assert.deepEqual(shifts[0].s.ledger.groups, shifts[1].s.ledger.groups)
  assert.equal(shifts[0].s.money - shifts[1].s.money, rushPrice)
})
