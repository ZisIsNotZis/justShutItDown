import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { guestHistory } from '../../src/orders.js'
import { guide } from '../../src/guide.js'
import { signPocket, sealHint } from '../../src/packing.js'
import { pharmacyShift, pharmacyWeek } from '../../tools/sim/simulate-pharmacy.mjs'

for (const [hot, cents] of [
  ['warm', 2200],
  ['warmLatte', 2700],
  [null, 2100],
]) {
  test(
    '药房两人带到四人，逐签跟单、三班读档、按杯计价 ' + (hot ?? '冷饮'),
    () => {
      const s = pharmacyWeek(hot)
      assert.equal(s.served, 4)
      assert.equal(s.ledger.flows.售茶, cents)
      assert.equal(s.ledger.strawSupply.used, 4)
      assert.equal(s.book.reviews[0].kind, '好评')
      assert.match(guestHistory(s.book).join(' '), /2杯 → 3杯 → 4杯/)
      assert.equal(s.bays.甲位, null)
    },
  )
}
test('一杯失温时先别贴封签，阿满等原杯回温后整袋交付，配管不重复', () => {
  const s = pharmacyWeek('warm', '甲位封袋')
  const bag = s.bays.甲位
  tick(s, bag.cups[3].coolAt - 42 - s.time)
  assert.equal(signPocket(s, '甲位').slot, 3)
  assert.match(guide(s)[1], /抽 4 号杯/)
  assert.match(sealHint(s, '甲位'), /回温/)
  s.money = 100
  act(s, '请店员', 0)
  act(s, '店员装袋', 0)
  tick(s, 5)
  assert.ok(!bag.sealed)
  act(s, '抽甲位3', 0)
  assert.equal(guide(s)[0], '封杯')
  act(s, '揭盖', 0)
  act(s, 1, 0)
  tick(s, 6)
  for (const id of [1, '封杯', '甲位']) act(s, id, 0)
  tick(s, 10)
  assert.equal(s.served, 4)
  assert.equal(s.ledger.strawSupply.used, 4)
  assert.equal(s.ledger.flows.补封签, undefined)
  assert.equal(s.ledger.flows.杯材, -125)
})
test('取消退回两人，历史独立于好评窗口，已售罄的奶茶不硬塞入单', () => {
  const s = pharmacyWeek('warm', '甲位封袋')
  tick(s, s.book.queue[0].due - s.time + 0.1)
  assert.equal(s.book.historyByGuest.街口药房.at(-1).outcome, '取消')
  const reset = fresh()
  reset.book.historyByGuest = structuredClone(s.book.historyByGuest)
  assert.equal(pharmacyShift(reset).qty, 2)
  const t = fresh()
  t.book.historyByGuest = {
    街口药房: s.book.historyByGuest.街口药房.slice(0, 2),
  }
  const sold = restore(structuredClone(t))
  sold.book.remaining = { latte: 0 }
  assert.equal(pharmacyShift(sold).qty, 2)
  assert.equal(sold.book.remaining.latte, 0)
  const o = pharmacyShift(t)
  assert.equal(o.qty, 4)
  act(t, '下架warm', 0)
  assert.equal(restore(structuredClone(t)).book.queue[0].items[3].drink, 'warm')
})
