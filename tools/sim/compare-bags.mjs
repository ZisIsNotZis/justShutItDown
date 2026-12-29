import { festivalMorning, runFestival } from './simulate-festival.mjs'
import { reload } from './simulate-sports.mjs'
import { act } from '../../src/shop.js'
import assert from 'node:assert/strict'

const morning = festivalMorning()
act(morning, '撑袋架', 0)
const rows = []
const physical = process.argv.includes('--physical')
const modes = ['front', 'paid', 'staff', 'auto']
if (physical) modes.push('load', 'return')
const singleTail = process.argv.includes('--single-tail')
for (const reach of [1, 0.5, 0]) {
  for (const mode of modes) {
    const s = reload(morning)
    const auto = ['auto', 'load', 'return'].includes(mode)
    const hired = mode === 'staff' || auto
    if (hired) {
      act(s, '请店员', 0)
      act(s, '撑袋架', 1)
      if (auto) act(s, '订袋', 1)
    }
    let r
    try {
      r = runFestival(s, true, reach, false, hired ? 'staff' : mode, {
        thirdSleeve: !singleTail,
        physical,
        reserveFolds: auto && mode !== 'auto' ? mode : null,
        parallel: physical,
      })
    } catch (error) {
      const c = s.hands[0]
      if (
        !singleTail ||
        hired ||
        !(error instanceof assert.AssertionError) ||
        !error.message.includes('检查杯签和新鲜度') ||
        !(c?.until <= s.time)
      )
        throw error
      console.warn('已过期，停止本条路线', {
        reach,
        mode,
        cup: c.label.n,
        served: s.served,
        late: s.time - c.until,
      })
      continue
    }
    const d = s.history[0]
    assert.equal(d.cups, 100)
    const b = d.bagSupply
    assert.equal(b.loose + b.paidUsed, 25)
    assert.equal(b.bought, b.paidUsed + b.dock + b.rack)
    assert.equal(s.opener.left, singleTail && !hired ? 0 : 5)
    assert.equal(b.byStaff, auto ? 20 : 0)
    const next = reload(s)
    act(next, '次日', 0)
    assert.equal(next.day, s.day + 1)
    assert.equal(next.opener.left, s.opener.left)
    assert.equal(next.ledger.openingPack.bags, b.dock + b.rack)
    if (auto) {
      assert.equal(b.paidUsed, mode === 'load' ? 15 : 20)
      assert.equal(d.packaging.bags.value, mode === 'load' ? 75 : 0)
      assert.equal(d.flows.打包袋, mode === 'load' ? -550 : -425)
    }
    rows.push({
      carry: next.ledger.openingPack.bags,
      blocked: +r.work.blocked.toFixed(2),
      reach,
      mode,
      seconds: +r.end.toFixed(2),
      actions: r.work.actions,
      metres: +r.work.walked.toFixed(1),
      sleeves: d.staffSleeves || 0,
      byStaff: b.byStaff,
      paid: b.paidUsed,
      loose: b.loose,
      bagCost: -d.flows.打包袋 / 100,
      wage: Math.abs(d.flows.工资 || 0) / 100,
      closing: d.closing / 100,
    })
  }
}
console.table(rows)
