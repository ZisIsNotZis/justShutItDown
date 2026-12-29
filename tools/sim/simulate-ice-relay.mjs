import assert from 'node:assert/strict'
import { earned } from './simulate-office.mjs'
import { line } from './simulate-line.mjs'
const rows = []
for (const iceLimit of [76, 88, 96, 100]) {
  for (const refill of [true, 'forecast']) {
    const s = earned()
    const result = line({
      s,
      maker: true,
      iceLimit,
      rolling: true,
      refill,
      advance: true,
    })
    const d = s.history[0]
    assert.equal(d.cups, 100)
    assert.equal(d.flows.前台制冰水电, -d.madeIce)
    assert.equal(d.madeIce, iceLimit)
    if (refill === 'forecast') assert.equal(d.wasteIce, 0)
    rows.push({
      iceLimit,
      refill,
      time: +result.seconds.toFixed(1),
      metres: +result.staffMetres.toFixed(1),
      made: d.madeIce,
      moved: d.staffIce || 0,
      waste: d.wasteIce,
      net: d.net,
    })
  }
}
console.table(rows)
