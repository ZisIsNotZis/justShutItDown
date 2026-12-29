import { crates } from '../../src/supply.js'
import { pathToFileURL } from 'node:url'
import { week } from './simulate-velvet.mjs'
import assert from 'node:assert/strict'
export function compare(start = 0, count = 32) {
  return [
    [],
    ['parallel'],
    ['tea'],
    ['milk'],
    ['fruit'],
    ['fruit', 'tea', 'milk'],
  ].map((early) => {
    const stats = { milk: 0, tea: 0, fruit: 0, whole: 0, cartons: 0 }
    const total = {
      policy: early.join('+') || 'late',
      cups: 0,
      missed: 0,
      errors: 0,
      net: 0,
      wasteMilk: 0,
      wasteTea: 0,
      wasteFruit: 0,
    }
    for (let seed = start; seed < start + count; seed++) {
      const s = week('both', 540, true, seed, { early, stats })
      assert.equal(s.history.length, 7)
      stats.whole += s.supply.stock + 2 * crates(s.supply)
      stats.cartons +=
        [...s.dairy.shelf, ...s.dairy.dock].filter((c) => c.through > s.day)
          .length + (s.dairy.eta === null ? 0 : 2)
      for (const d of s.history)
        for (const key of Object.keys(total))
          if (key !== 'policy') total[key] += d[key] ?? 0
    }
    return { ...total, ...stats }
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  for (const start of [0, 32]) {
    console.log('首个种子', start)
    console.table(compare(start))
  }
