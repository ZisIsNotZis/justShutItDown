import assert from 'node:assert/strict'
import { financed } from './simulate-finance.mjs'
import { openRush } from './simulate-open.mjs'

const rows = []
for (const limit of [0, 4]) {
  let { s } = financed(false)
  for (let i = 0; i < 8; i++) {
    let manual = 0
    const r = openRush(s, true, Infinity, 300, null, true, {
      limit,
      rehire: i > 0,
      duties: i ? [] : [['店员订瓜'], ['店员订奶']],
      afterAction(s, id) {
        if (['订瓜', '订小瓜', '订三箱'].includes(id)) manual++
      },
    })
    s = r.closed
    assert.equal(s.phase, 'closed', JSON.stringify(r.stuck))
    const d = s.history[0]
    assert.ok(d.roster.prepper.melonOrders)
    const { melon, mini } = d.ingredients.rows
    assert.equal(manual, 0)
    assert.equal(melon.paid, d.caseOrders.melons ?? 0)
    assert.equal(mini.paid, d.caseOrders.mini ?? 0)
    rows.push({
      limit,
      day: s.day,
      served: r.served,
      missed: r.missed,
      errors: r.errors,
      crateCents: melon.paid,
      miniCents: mini.paid,
      usedCents: melon.expense + mini.expense,
      remainingCents: melon.value + mini.value,
      netCents: d.net,
      flows: d.flows,
    })
  }
}
console.log(JSON.stringify(rows, null, 2))
