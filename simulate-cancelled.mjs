import assert from 'node:assert/strict'
import { financed } from './simulate-finance.mjs'
import { openRush } from './simulate-open.mjs'

// Start each treatment from the same previous night. Every additional
// guest is still decided by the simulated shop, never replayed by force.
const rows = []
let { s } = financed(false)
for (let day = 7; day <= 13; day++) {
  const baseline = openRush(s, true, Infinity, 300, null, true, {
    rehire: day > 7,
    duties: day === 7 ? [['店员订瓜'], ['店员订奶']] : [],
  })
  assert.equal(baseline.closed.day, day)
  if (baseline.missed) {
    for (let mask = 0; mask < 12; mask++) {
      const prepare = !!(mask & 1),
        alternate = !!(mask & 2)
      const equipment =
        mask >= 8 ? ['装备料屏', '错峰取餐'] : mask >= 4 ? ['装备料屏'] : []
      const r =
        mask === 0
          ? baseline
          : openRush(s, true, Infinity, 300, null, true, {
              rehire: true,
              prepare,
              alternate,
              equipment,
            })
      assert.equal(r.closed.phase, 'closed')
      const d = r.closed.history[0]
      rows.push({
        day,
        prepare,
        alternate,
        equipment,
        served: r.served,
        missed: r.missed,
        errors: r.errors,
        time: r.time,
        net: r.net,
        cancellations: d.lostGroups ?? [],
      })
    }
  }
  s = baseline.closed
}
console.log(JSON.stringify(rows, null, 2))
