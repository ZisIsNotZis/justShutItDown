import { redRush } from './simulate-red.mjs'
import assert from 'node:assert/strict'

// First pair to the free worktop, second pair to the usual pickup row.
// Compare against the identical equipment layout without changing staffing.
const rows = []
for (const reach of [0, 0.35, 0.75, 1.25])
  for (const bench of ['后台', '加瓜', '取杯', '加冰', '封杯'])
    for (const spout of [0, 3])
      for (const relayPairs of [0, 1]) {
        let state
        const config = {
          reach,
          bench,
          spout,
          relayPairs,
          delegate: true,
          dual: true,
          paired: true,
          rolling: true,
          pads: 5,
          freePad: true,
          badge: true,
          observe(s) {
            state = s
          },
        }
        const row = { reach, bench, spout, relayPairs }
        rows.push(row)
        try {
          const r = redRush(config)
          for (const field of [
            'time',
            'staged',
            'staffWalk',
            'walked',
            'blocked',
            'served',
            'sales',
            'errors',
            'waste',
            'red',
          ])
            row[field] = r[field]
          row.benchStarts = state.monitor.current.carry.bench?.starts ?? 0
        } catch (e) {
          row.failure = e.message
        }
      }
console.log(JSON.stringify(rows, null, 2))
for (const r of rows) {
  assert.ok(!r.failure, r.failure)
  assert.equal(r.benchStarts, r.relayPairs)
  assert.equal(r.served, 12)
  assert.equal(r.sales, 9200)
  assert.equal(r.errors + r.waste + r.red, 0)
}
