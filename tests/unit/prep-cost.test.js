import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { shortageReport, quoteLines } from '../../src/rack.js'
import { waterBill } from '../../src/boiler.js'

const batch = { cups: 12, tea: 3000, milk: 780, fruit: 5, pearls: 6, sugar: 4 }
test('备料预留逐笔对实付，烧水半升读档已记账的部分不再预留', () => {
  let s = fresh()
  const plan = () => shortageReport(s, batch, 3).quote
  const cost = plan().prep
  assert.deepEqual(cost, {
    tea: 300,
    milk: 600,
    melon: 500,
    pearls: 300,
    sugar: 40,
    water: 40,
    total: 1780,
  })
  const balance = plan().afterPrep
  act(s, '烧水机', 0)
  tick(s, 3)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(waterBill(s), 12)
  assert.equal(plan().prep.water, 28)
  assert.equal(plan().afterPrep, balance)
  tick(s, 7)
  assert.equal(plan().prep.water, 0)
  for (const id of ['茶包', '泡茶', '珍珠锅', '鲜奶', '取瓜']) act(s, id, 0)
  act(s, '取杯', 1)
  for (let i = 0; i < 4; i++) act(s, '糖泵', 1)
  const paid = ['茶底', '珍珠', '整瓜', '鲜奶', '糖浆'].reduce(
    (n, k) => n - s.ledger.flows[k],
    0,
  )
  assert.equal(paid + waterBill(s), cost.total)
})
test('明早剔除过期货，夹签奶先开，先用临期小瓜，不挪用今天的热水', () => {
  const s = fresh()
  s.phase = 'service'
  s.boiler.litres = 5
  s.dairy.shelf = [
    { through: 1, consigned: true },
    { through: 3, consigned: true },
    { through: 3, clip: true },
  ]
  s.supply.spareLots = [{ through: 2, mini: true }]
  s.supply.spare = 1
  s.dry.consigned = 1
  const read = (n) => shortageReport(s, { ...batch, fruit: n }).quote.prep
  const before = structuredClone(s)
  assert.deepEqual(read(2), {
    tea: 300,
    milk: 0,
    melon: 0,
    pearls: 150,
    sugar: 40,
    water: 40,
    total: 530,
  })
  assert.equal(read(3).melon, 500)
  assert.deepEqual(s, before)
  delete s.dairy.shelf[2].clip
  assert.equal(read(2).milk, 600)
})
test('原料和杯袋现款够，开工仍缺钱，报价与投料分开', () => {
  const s = fresh()
  const report = () => shortageReport(s, batch, 3)
  const q = report().quote
  s.money = (q.packed.total + q.reserve + q.prep.total - 1) / 100
  assert.equal(report().quote.packed.short, 0)
  assert.equal(report().quote.afterPrep, -1)
  assert.match(quoteLines(report()).join(' '), /开工后预计差 ¥0.01/)
})

test('次日换下四泵过期糖，预留只算一次，纯茶不换泵', () => {
  const s = fresh()
  s.day = 10
  s.syrup.opened = 7
  s.syrup.left = 4
  const plan = () => shortageReport(s, batch, 3)
  const baseline = plan().quote.prep.total
  s.phase = 'service'
  const report = plan()
  assert.equal(report.quote.prep.total, baseline + 40)
  assert.match(quoteLines(report).join(' '), /换下过期糖浆 ¥0.40/)
  assert.equal(
    shortageReport(s, { ...batch, sugar: 0 }, 3).quote.prep.total,
    baseline - 40,
  )
  s.day++
  s.phase = 'prep'
  const before = plan().quote.afterPrep
  act(s, '糖瓶架', 0)
  act(s, '糖泵', 0)
  assert.equal(s.ledger.flows.过期糖浆, -40)
  assert.equal(plan().quote.prep.total, baseline)
  assert.equal(plan().quote.afterPrep, before)
})
