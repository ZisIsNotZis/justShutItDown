import { twoRosters } from '../roster-fixture.mjs'
import { operate } from '../../src/shop.js'
import { rush } from './simulate-guided-rush.mjs'
import assert from 'node:assert/strict'

const baseline = twoRosters()
const results = []
for (const pace of [0.2, 0.3, 0.5]) {
  const plans = process.argv.includes('--isolate')
    ? [1, 2, 3, 4, 5, 6].map((mask) => [6, 6, mask])
    : [
        [7, 7],
        [7, 6],
        [6, 7],
        [6, 6],
      ]
  for (const [staff, prepper, mask] of plans) {
    const initial = structuredClone(baseline)
    for (const [id, day] of [
      ['请店员', staff],
      ['请备料员', prepper],
    ])
      operate(initial, id, 1, 0.1, false, false, day)
    assert.equal(initial.staff.hiredFrom, staff)
    assert.equal(initial.prepper.hiredFrom, prepper)
    assert.equal(initial.ledger.flows.工资, -4800)
    // Hold the prepper constant. 0 and 7 already occur in the main run.
    if (mask & 1) operate(initial, '接杯区域', 0)
    if (mask & 2) operate(initial, '店员装袋', 0)
    if (mask & 4) operate(initial, '店员补冰', 1)
    const left = initial.staff.assignment === 1,
      bagging = !!initial.staff.bagging,
      forecast = !!initial.staff.forecastIce
    let end
    const r = rush(100, 'auto', pace, true, null, false, null, false, null, {
      initial,
      stage: 'left',
      sweepSeconds: 0.22,
      atFinish(s) {
        end = s
      },
    })
    results.push({
      pace,
      staff,
      prepper,
      left,
      bagging,
      forecast,
      served: r.served,
      seconds: r.t,
      actions: r.actions,
      direct: r.staff,
      packed: end.staff.packed ?? 0,
      ice: end.staff.iceMoved ?? 0,
      deliveries: r.received ?? 0,
      loaded: r.loaded ?? 0,
      sales: end.ledger.flows.售茶 ?? 0,
      restored: r.saved,
    })
  }
}
console.log(JSON.stringify(results, null, 2))
