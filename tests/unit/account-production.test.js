import test from 'node:test'
import assert from 'node:assert/strict'
import { runAccounts } from '../../tools/sim/simulate-accounts.mjs'
import { act } from '../../src/shop.js'
import { prepReport, batchPlan } from '../../src/prep-screen.js'
test('三科对账日从新档实做八天，开料预计和打烊余料一致，设备支出只扣一次', () => {
  const prep = runAccounts({ preview: true })
  assert.equal(prepReport(prep), undefined)
  act(prep, '装备料屏', 0)
  const { batch } = prepReport(prep)
  assert.deepEqual(batch, {
    water: 6,
    brew: 4,
    bags: 2,
    tea: 720,
    milk: 520,
    pearls: 2,
  })
  for (const parallel of [false, true])
    for (const hold of [false, true]) {
      const s = runAccounts({ parallel, hold })
      assert.deepEqual(
        s.history.map((d) => d.cups).reverse(),
        [1, 1, 2, 4, 12, 0, 0, 12],
      )
      const d = s.history[0],
        group = d.groups[d.accounts.id]
      assert.equal(group.bags, 3)
      assert.equal(group.paid, 12)
      assert.equal(d.accounts.next, 11)
      assert.equal(d.flows.售茶, 9200)
      assert.equal(d.water, batch.water)
      assert.equal(d.wasteTea, batch.tea)
      assert.equal(d.wasteMilk, batch.milk)
      assert.equal(d.wastePearls, batch.pearls)
      assert.equal(d.drainedWater, hold ? 0 : 5)
      assert.equal(d.net, hold ? 6137 : 6097)
      assert.equal(d.closing - d.opening, d.net - 1600)
      assert.equal(Math.round(group.last.at * 100), parallel ? 11118 : 12843)
    }
})
test('只有预订页计算开料，半锅、满盒、跨升和当日下架按需重算', () => {
  assert.deepEqual(batchPlan({ tea: 1001, milk: 780, pearls: 3 }), {
    water: 3,
    brew: 2,
    bags: 1,
    tea: 999,
    milk: 0,
    pearls: 0,
  })
  const s = runAccounts({ preview: true })
  act(s, '装备料屏', 0)
  act(s, '下架boba', 0)
  assert.equal(prepReport(s).batch, undefined)
  act(s, '上架boba', 0)
  act(s, '接单开关', 0)
  assert.equal(prepReport(s).batch, undefined)
})
