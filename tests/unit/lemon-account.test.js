import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { earnLemon } from '../../tools/sim/simulate-lemon.mjs'
import { prepReport, prepDemand } from '../../src/prep-screen.js'
import { quoteLines, shortageReport } from '../../src/rack.js'

function opening() {
  const s = earnLemon(5)
  for (const id of ['装备料屏', '货架感应', '算缺口']) act(s, id, 0)
  return s
}
test('新档四次交付后会计带来三科预约，补订含整筐，货到和切片按感应范围计', () => {
  let s = opening()
  const use = (id) => act(s, id, 0)
  const row = () => prepReport(s).rows.at(-1)
  assert.deepEqual(
    s.history.map((d) => d.cups),
    [4, 2, 1, 1],
  )
  assert.equal(prepDemand(s).cups, 12)
  assert.equal(row().need, 4)
  assert.equal(prepReport(s).quote.total, 1200)
  assert.match(quoteLines(prepReport(s)).join(' '), /柠檬 1 筐 ¥2.00/)
  assert.match(
    quoteLines(prepReport(s)).join(' '),
    /全买净果自切 ¥3.20 · 全拆包 ¥4.80/,
  )
  use('收柠檬')
  assert.equal(row().next, '等到货')
  assert.equal(prepReport(s).quote.total, 1000)
  tick(s, 24)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(row().next, '收柠檬')
  use('收柠檬')
  assert.equal(row().next, '放果筐')
  use('洗瓜')
  assert.equal(row().next, '看洗池')
  tick(s, 2.5)
  use('洗瓜')
  use('柠檬架')
  assert.equal(row().shelf, 4)
  assert.equal(row().gap, 0)
  use('切柠檬')
  assert.equal(row().shelf, 3)
  assert.equal(row().next, '查切片')
  const lines = quoteLines(prepReport(s)).join(' ')
  assert.match(lines, /先看刀盘.*末筐改买 1 颗净果自切.*少 ¥1.20/)
  assert.match(lines, /全买净果自切 ¥0.80 · 全拆包 ¥1.20/)
  assert.equal(row().packs, 1)
  use('收柠檬')
  assert.equal(row().delivery, 4)
  assert.equal(row().packs, 0)
  assert.equal(row().next, '等到货')
  tick(s, 24)
  assert.equal(row().next, '先切完')
  assert.equal(s.ledger.flows.整筐柠檬, -400)
})
test('整果隔夜得重洗，预约日过期的原料不能抵缺口', () => {
  const s = opening()
  const row = () => prepReport(s).rows.at(-1)
  s.citrusStock = {
    place: 'rack',
    dayWashed: s.day - 1,
    through: s.day,
    count: 4,
  }
  assert.equal(row().next, '重洗筐')
  s.citrusStock.through--
  assert.equal(row().excluded, 4)
  assert.equal(row().next, '退果筐')
  assert.equal(row().orderCents, 200)
  assert.match(quoteLines(prepReport(s)).join(' '), /剔除到期货 .*柠檬 4 颗/)
})

test('整筐报价保留现金预算，散买只替换更便宜的末筐', () => {
  const s = opening()
  const plan = prepDemand(s)
  for (const lemon of [2, 3, 4, 5, 6, 7, 8]) {
    const report = shortageReport(s, { ...plan, lemon }, 3)
    const text = quoteLines(report).join(' ')
    assert.equal(report.rows.at(-1).orderCents, Math.ceil(lemon / 4) * 200)
    if (lemon % 4 === 1) assert.match(text, /末筐改买 1 颗净果自切.*少 ¥1.20/)
    else if (lemon % 4 === 2)
      assert.match(text, /末筐改买 2 颗净果自切.*少 ¥0.40/)
    else assert.doesNotMatch(text, /末筐改买/)
  }
})
