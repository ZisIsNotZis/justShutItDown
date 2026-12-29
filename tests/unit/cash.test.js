import test from 'node:test'
import assert from 'node:assert/strict'
import { earned, open, serve } from '../../tools/sim/simulate-office.mjs'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { officePayment, cashNote } from '../../src/cash.js'
import { heatWater, prepareFive, resetStations } from '../../src/simulate-prep.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
const collect = (s) => act(s, '收备料款' + s.book.queue[0].id, 0)
function check(s) {
  const a = s.ledger.advance
  const outstanding = a ? a.received - a.applied - a.refunded : 0
  const balance =
    s.ledger.opening +
    Object.values(s.ledger.flows).reduce((sum, x) => sum + x, 0) +
    outstanding
  assert.equal(Math.round(s.money * 100), balance)
  const credit = s.ledger.credit
  if (credit)
    assert.equal(
      credit.opening + credit.drawn - credit.repaid,
      Math.max(0, -balance),
    )
}
test('仅已开门团单可收一次，搭档迟到请求和旧单号无效，拒绝持杯', () => {
  const s = room(earned(3))
  const receive = (seat, id = 4) =>
    command(s, seat, { id: '收备料款' + id, h: 0 })
  receive(0)
  open(s)
  act(s, '取杯', 0)
  receive(0)
  receive(1, 3)
  assert.equal(s.money, 26.7)
  receive(1)
  receive(1)
  receive(0)
  assert.equal(s.money, 36.7)
  assert.equal(s.ledger.flows.售茶, undefined)
  check(s)
  const single = fresh()
  open(single)
  collect(single)
  assert.equal(single.money, 30)
})
test('五杯、三十杯、百杯全交与部分超时，预收只影响回款时间', () => {
  for (const qty of [5, 30, 100])
    for (const n of [0, 1, qty - 1, qty]) {
      const run = (prepaid) => {
        let s = earned()
        act(s, '小叶接' + qty, 0)
        open(s)
        if (prepaid) collect(s)
        for (let i = 0; i < n; i++) {
          serve(s)
          if (i === 0) {
            s = reload(s)
            assert.equal(officePayment(s)?.order, undefined)
            collect(s)
          }
          check(s)
        }
        tick(s, 3000)
        check(s)
        assert.equal(s.served, n)
        act(s, '打烊', 0)
        check(s)
        assert.equal(s.phase, 'closed')
        return s.history[0]
      }
      const paid = run(true),
        normal = run(false)
      assert.equal(paid.closing, normal.closing)
      assert.equal(paid.net, normal.net)
      assert.deepEqual(paid.flows, normal.flows)
      assert.equal(paid.advance.applied, n * 200)
      assert.equal(paid.advance.refunded, (qty - n) * 200)
    }
})
test('四杯整袋只在核完后抵款，末杯迟到仅退两元', () => {
  let s = earned(3)
  open(s)
  collect(s)
  act(s, '打包袋', 1)
  act(s, '甲位', 1)
  for (let i = 0; i < 4; i++) {
    s.hands[0] = { fruit: true, tea: 300, hits: 4, lid: true, ice: true }
    act(s, '标签机', 0)
    act(s, '甲位', 0)
  }
  tick(s, 2.9)
  s = reload(s)
  assert.equal(s.money, 36.75)
  assert.equal(s.ledger.advance.applied, 0)
  tick(s, 0.2)
  assert.equal(s.money, 56.75)
  assert.equal(s.ledger.flows.售茶, 2800)
  assert.equal(s.ledger.advance.applied, 800)
  tick(s, 210)
  assert.equal(s.money, 54.75)
  check(s)
})
test('先收再订瓜，退款和租金形成隔夜欠款，次日售茶优先还欠款', () => {
  let s = earned(3)
  open(s)
  act(s, '请店员', 0)
  act(s, '订瓜', 0)
  assert.equal(s.supply.eta, null)
  collect(s)
  act(s, '订瓜', 0)
  assert.match(cashNote(s), /现在退会欠 ¥5.00/)
  tick(s, 201)
  assert.equal(s.money, -5)
  act(s, '打烊', 0)
  assert.equal(s.money, -13)
  assert.match(s.history[0].quote, /退了 10 块.*倒欠 13.00/)
  check(s)
  s = reload(s)
  act(s, '次日', 0)
  open(s)
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  prepareFive(s)
  tick(s, 5)
  act(s, '泡茶', 0)
  for (const id of [
    '取杯',
    '标签机',
    '加瓜',
    '暴锤',
    '暴锤',
    '暴锤',
    '暴锤',
    1,
    '茶阀',
  ])
    act(s, id, 0)
  tick(s, 3.75)
  for (const id of ['茶阀', 1, '制冰机', '封杯', '出餐']) act(s, id, 0)
  assert.equal(s.served, 1, JSON.stringify(s.hands))
  assert.equal(s.money, -9.3)
  assert.deepEqual(s.ledger.credit, {
    opening: 1300,
    drawn: 330,
    repaid: 700,
    peak: 1630,
  })
  check(s)

  for (const drink of ['melon', 'melon', 'jasmine']) {
    act(s, '接单开关', 0)
    while (!s.book.queue.length && s.time < 250) tick(s, 1)
    act(s, '接单开关', 0)
    tick(s, 0.3)
    const o = s.book.queue[0]
    assert.equal(o.drink, drink)
    for (const id of ['取杯', '标签机']) act(s, id, 0)
    if (drink === 'melon')
      for (const id of ['加瓜', '暴锤', '暴锤', '暴锤', '暴锤']) act(s, id, 0)
    act(s, 1, 0)
    act(s, '茶阀', 0)
    tick(s, drink === 'melon' ? 3.75 : 4.75)
    act(s, '茶阀', 0)
    act(s, 1, 0)
    if (o.ice) act(s, '制冰机', 0)
    act(s, '封杯', 0)
    const result = act(s, '出餐', 0)
    assert.equal(s.hands[0], null, result)
    check(s)
  }
  assert.equal(s.money, 7.8)
  resetStations(s)
  act(s, '打烊', 0)
  check(s)
  assert.equal(s.phase, 'closed')
  assert.equal(s.money, 11.16)
})
