// Enable post-reunion receipt keeping only. The week, seed, money and
// counter constraints are those of the existing fruit-only route.
import assert from 'node:assert/strict'
import { week } from './simulate-velvet.mjs'
import { tableGuests } from '../../src/regular-table.js'
import { openingSchedule } from '../../src/orders.js'
import { act } from '../../src/shop.js'

const rows = []
for (let seed = 0; seed < (process.argv.includes('--smoke') ? 2 : 32); seed++) {
  for (const suggest of [false, true]) {
    const s = week('both', 540, suggest, seed, {
      plaque: { served: { day: 0 } },
    })
    const counts = s.history
      .map(
        (d) =>
          tableGuests({ ...s, day: d.day }).filter((g) => g.rows.length === 2)
            .length,
      )
      .reverse()
    const errors = s.history.reduce((a, d) => a + d.errors, 0)
    act(s, '次日', 0)
    assert.equal(s.day, 8)
    act(s, '街坊作证', 0)
    const cups = s.book.host?.party.length ?? 0
    assert.equal(cups, counts.at(-1) >= 2 ? counts.at(-1) * 4 : 0)
    const schedule = openingSchedule(s, 0)
    const accepted = !!s.book.host && schedule.some((o) => o.p === s.book.host)
    rows.push({
      seed,
      suggest,
      counts,
      errors,
      cups,
      accepted,
      other: schedule.reduce(
        (n, o) => (o.p === s.book.host ? n : n + o.qty),
        0,
      ),
    })
  }
}
console.log(JSON.stringify(rows))
