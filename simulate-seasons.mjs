// Four weeks of the same two-fruit menu. Verify the actual ledger
// and stock, not a seasonal sales prediction.
import assert from 'node:assert/strict'
import { week } from './simulate-velvet.mjs'
const rows = []
const early = process.argv.includes('--parallel') ? ['parallel'] : []
for (let seed = 0; seed < (process.argv.includes('--smoke') ? 2 : 32); seed++) {
  const s = week('both', 540, true, seed, { days: 28, early })
  assert.equal(s.history.length, 28)
  let balance = 13000
  let recycled = 0
  const cups = []
  for (const d of s.history.toReversed()) {
    assert.equal(d.opening, balance)
    balance += Object.values(d.flows).reduce((sum, v) => sum + v, 0)
    assert.equal(d.closing, balance)
    recycled += (d.flows.纸板回收 ?? 0) / 20
    cups.push(d.cups)
  }
  assert.equal(recycled + s.supply.flats, s.supply.received)
  assert.equal(Math.round(s.money * 100), balance)
  const sum = (k) => s.history.reduce((n, d) => n + d[k], 0)
  rows.push({
    seed,
    cups,
    missed: sum('missed'),
    late: s.history.filter((d) => d.missed).map((d) => [d.day, d.lateByKind]),
    errors: sum('errors'),
    recycled,
    balance,
  })
}
console.log(JSON.stringify(rows, null, 0))
