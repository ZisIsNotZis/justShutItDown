import { runDouble } from './sim/simulate-pearl-batch.mjs'
import assert from 'node:assert/strict'
const totals = { cases: 0, served: 0, cold: 0, past: 0, stand: 0, staff: 0 }
for (const first of [false, true])
  for (const dt of [0.25, 0.31, 0.4, 0.55, 0.7, 0.85, 1])
    for (const stock of [0, 1, 2, 6])
      for (const stand of [false, true])
        for (const spray of [false, true]) {
          const opts = { first, dt, stock, stand, spray, crew: true }
          const { s } = runDouble({ ...opts, meter: true })
          const control = runDouble(opts).s
          const l = s.ledger.machineLog
          assert.equal(s.served, control.served)
          assert.equal(l.sold, s.served)
          assert.equal(l.rows.搅拌机.sold, s.served)
          assert.ok((l.rows.接杯架?.sold ?? 0) <= s.served)
          assert.ok((l.cold?.sold ?? 0) <= s.served)
          totals.cases++
          totals.served += s.served
          totals.cold += l.cold?.sold ?? 0
          totals.past += l.cold?.past ?? 0
          totals.stand += l.rows.接杯架?.sold ?? 0
          totals.staff += s.ledger.staffLiners ?? 0
        }
console.log(totals)
