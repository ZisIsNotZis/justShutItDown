import { earned } from './simulate-office.mjs'
import { trace } from '../trace-line.mjs'
import { trayOut } from '../../src/melon.js'
import assert from 'node:assert/strict'
const start = earned()
const rows = []
for (const earlyBag of [false, true])
  for (const fruitRoute of ['counter', 'tray', 'swap']) {
    let stalled = 0
    const s = structuredClone(start)
    const {
      seconds,
      walked,
      actions,
      waited,
      staffMetres,
      pairs,
      trips,
      bagTrips,
      cost,
    } = trace({
      s,
      earlyBag,
      fruitRoute,
      rolling: true,
      specialist: true,
      cutter: true,
      cleaner: true,
      observe(s, d) {
        if (trayOut(s) && s.prep.board?.cuts >= 2) stalled += d
      },
    })
    assert.equal(s.served, 100)
    assert.equal(cost, -625)
    assert.equal(s.ledger.errors, 0)
    assert.equal(s.ledger.wasteFruit, 0)
    rows.push({
      fruitRoute,
      earlyBag,
      seconds,
      walked,
      actions,
      waited,
      stalled,
      staffMetres,
      pairs,
      trips,
      bagTrips,
      net: s.history[0].net / 100,
    })
  }
console.table(
  rows.map((r) =>
    Object.fromEntries(
      Object.entries(r).map(([k, v]) => [
        k,
        typeof v === 'number' ? +v.toFixed(2) : v,
      ]),
    ),
  ),
)
