import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { act, restore, tick } from '../../src/shop.js'
import { compare, week } from '../../tools/sim/simulate-velvet.mjs'
import { prepared } from '../../tools/velvet-fixture.mjs'
import { resetStations } from '../../src/simulate-prep.js'

test('逐班售茶明细与收银流水相符，购机累计保留当天快照', () => {
  const s = week('both')
  let sales = 0,
    sold = 0,
    opening = 13000
  for (const d of s.history.toReversed()) {
    const rows = Object.values(d.sales)
    assert.equal(
      rows.reduce((a, b) => a + b.cups, 0),
      d.cups,
    )
    assert.equal(
      rows.reduce((a, b) => a + b.cents, 0),
      d.flows.售茶,
    )
    assert.equal(d.opening, opening)
    assert.equal(
      d.closing,
      opening + Object.values(d.flows).reduce((a, b) => a + b, 0),
    )
    opening = d.closing
    sold += d.blenderSales
    sales += d.sales.绵瓜鲜奶茶.cents
    assert.equal(d.blender.sales, sales)
    assert.equal(d.blender.sold, sold)
    assert.equal(d.blender.cost, 7600)
  }
  assert.equal(s.history.filter((d) => d.quote.includes('绵瓜流水')).length, 1)
  assert.ok(s.history[0].blender.sales > s.history.at(-1).blender.sales)
})
test('整缸作废只记出缸与全部损耗，超时后不计销量', () => {
  const s = prepared()
  act(s, '搅拌机', 0)
  tick(s, 4)
  act(s, '冲洗搅拌机', 1)
  tick(s, 100)
  assert.equal(s.ledger.blends, 1)
  assert.equal(s.ledger.dumpedBlends, 1)
  assert.equal(s.ledger.wasteIce, 1)
  assert.equal(s.ledger.wasteSugar, 1)
  assert.equal(s.ledger.wasteMilk, 130)
  assert.deepEqual(s.ledger.milkLoss, { blender: 130 })
  assert.equal(s.blender.register.sales, 0)
  assert.equal(s.ledger.sales, undefined)
})
test('旧档只记接档后交付，旧机器历史出缸数不推算成流水', () => {
  const s = prepared()
  delete s.blender.register
  s.blender.finished = 170
  restore(s)
  act(s, '搅拌机', 0)
  tick(s, 4)
  act(s, '搅拌机', 0)
  tick(s, 1)
  act(s, '搅拌机', 1)
  act(s, '封杯', 0)
  act(s, '出餐', 0)
  resetStations(s)
  tick(s, 2)
  act(s, '打烊', 0)
  assert.deepEqual(s.history[0].blender, {
    from: 1,
    partial: true,
    sold: 1,
    sales: 1300,
  })
})
test('看板三档营业时长的两条现金差额曲线与七日回放相符', () => {
  const text = readFileSync(
    new URL('../../dashboard.html', import.meta.url),
    'utf8',
  )
  const plot = JSON.parse(
    text.match(/<script id="velvet-data" type="application\/json">([^<]+)</)[1],
  )
  for (const stop of [240, 360, 540]) {
    const rows = compare(stop)
    for (const route of ['both', 'velvet']) {
      const a = rows.filter((r) => r.route === route)
      assert.deepEqual(
        plot[stop][route],
        a.map((r) => r.delta),
      )
    }
  }
})
