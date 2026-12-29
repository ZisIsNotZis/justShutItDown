import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { decant } from '../../src/decant.js'
import { soldTrace, showMachineLog, tapFeedback } from '../../src/machine-log.js'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { prepReport } from '../../src/prep-screen.js'
import { tailAdvice } from '../../src/rush-bag.js'
import { guide } from '../../src/guide.js'

test('手阀按实收配方核量，细流接续与读档保留；中途装表、分茶不倒推', () => {
  let s = fresh()
  s.money = 100
  s.tea = 3000
  s.teaDate = 360
  s.slots[1] = cup()
  act(s, '茶阀', 0)
  tick(s, 0.5)
  act(s, '计件器', 1)
  tick(s, 0.5)
  act(s, '茶阀', 0)
  soldTrace(s, s.slots[1], 80)
  assert.equal(s.ledger.machineLog.manual, undefined)
  for (let n = 0; n < 4; n++) {
    s.slots[1] = cup()
    act(s, '茶阀', 0)
    tick(s, 2.5)
    act(s, '小流量', 0)
    if (n === 2) s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 0.5)
    act(s, '茶阀', 0)
    assert.equal(tapFeedback(s), '')
    soldTrace(s, s.slots[1], 220)
  }
  assert.match(tapFeedback(s), /少 8 ml/)
  s.slots[1] = cup()
  act(s, '茶阀', 0)
  tick(s, 1)
  act(s, '茶阀', 0)
  act(s, 1, 0)
  s.slots[2] = cup()
  decant(s, 0, 2, 0.1)
  assert.ok(!s.hands[0].manualFlow && !s.slots[2].manualFlow)
  const d = s.ledger.machineLog.manual
  assert.deepEqual([d.cups, d.under, d.over], [4, 32, 0])
})
test('百杯手阀逐档提前关，余茶、实交、排茶合计守恒；换批前预警连补两种料', () => {
  const start = festivalMorning()
  for (const id of ['计件器', '撑袋架', '装备料屏', '货架感应', '算缺口'])
    act(start, id, 0)
  const cupPlan = prepReport(start).quote.cups
  const days = []
  for (let half = 0; half <= 22; half++) {
    const leadMl = half / 2
    let first
    const { s } = runFestival(structuredClone(start), true, 1, false, 'paid', {
      cupPlan,
      leadMl,
      drain: true,
      beforeTea(s, n) {
        if (leadMl === 11 && n === 97) first = structuredClone(s)
      },
    })
    const d = s.history[0],
      m = d.machineLog.manual
    assert.equal(s.served, 100)
    assert.equal(m.cups, 100)
    assert.equal(-d.flows.茶底, leadMl < 7.5 ? 2900 : 2800)
    assert.ok(
      Math.abs(27600 + m.over - m.under + d.wasteTea - -d.flows.茶底 * 10) < 1,
      JSON.stringify([leadMl, m, d.wasteTea, d.closingTea]),
    )
    if (leadMl === 0 || leadMl === 11) days.push(d)
    if (first) {
      assert.match(tailAdvice(first), /末袋要补珍珠/)
      assert.equal(guide(first)[0], '排茶')
      const staged = structuredClone(first)
      for (const id of ['取杯', '标签机', 1]) act(staged, id, 0)
      assert.match(tailAdvice(staged, staged.slots[1].label), /末袋要补珍珠/)
      assert.equal(guide(staged)[0], '排茶')
      for (const edit of [
        (t) => (t.kitchen.pot.left = 8),
        (t) => t.printer.roll.shift(),
        (t) => (t.teaDate = t.time + 100),
        (t) => (t.leaves.packets = 0),
        (t) => (t.reserve = { tea: 800 }),
        (t) => (t.tea = 800),
      ]) {
        const copy = structuredClone(first)
        edit(copy)
        assert.equal(tailAdvice(copy), undefined)
      }
    }
  }
  const rows = [],
    write = (...a) => rows.push(a.join(' '))
  showMachineLog(days, write, write)
  assert.match(rows.join(' '), /手阀实交 200 杯 多接 1140 ml · 少接 0 ml/)
})
