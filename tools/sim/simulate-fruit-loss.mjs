import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { week as run } from './simulate-velvet.mjs'
import { fruitBreakdown } from '../../src/fruit-loss.js'
import { stockChange } from '../../src/stock-value.js'
import { week, stockComparison } from '../../src/week.js'
const baseline = JSON.parse(
  readFileSync(new URL('../../docs/data/season-ledgers.json', import.meta.url)),
).sequential
const rows = []
for (const ref of baseline.slice(
  0,
  process.argv.includes('--smoke') ? 2 : 32,
)) {
  const pair = []
  for (const smallTail of [false, true]) {
    const s = run('both', 540, true, ref.seed, { days: 28, smallTail })
    const days = s.history.toReversed()
    assert.equal(days.length, 28)
    const balance = Math.round(s.money * 100)
    if (!smallTail) {
      assert.equal(balance, ref.balance)
      assert.deepEqual(
        days.map((d) => d.cups),
        ref.cups,
      )
    }
    const losses = {}
    let opening = 13000
    for (const d of days) {
      assert.equal(d.opening, opening)
      opening += Object.values(d.flows).reduce((a, b) => a + b, 0)
      assert.equal(d.closing, opening)
      const entries = Object.entries(fruitBreakdown(d))
      assert.equal(
        entries.reduce((n, [, count]) => n + count, 0),
        d.wasteFruit,
      )
      for (const [k, count] of entries) losses[k] = (losses[k] || 0) + count
    }
    const change = stockChange(s.history)
    assert.ok(Number.isSafeInteger(change))
    for (const i of [0, 7, 14]) {
      const { current, previous } = week(s.history, i)
      const comparison = stockComparison(current, previous)
      assert.ok(comparison)
      assert.equal(
        comparison.adjusted,
        current.net +
          stockChange(current.days) -
          previous.net -
          stockChange(previous.days),
      )
    }
    const sum = (key) => days.reduce((n, d) => n + d[key], 0)
    pair.push({
      balance,
      change,
      cups: sum('cups'),
      missed: sum('missed'),
      errors: sum('errors'),
      waste: sum('wasteFruit'),
      losses,
      mini: days.filter((d) => d.flows.订小瓜).length,
    })
  }
  rows.push({ seed: ref.seed, crate: pair[0], tail: pair[1] })
}
console.log(JSON.stringify(rows))
