import { financed } from './simulate-finance.mjs'
import { openRush } from './simulate-open.mjs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

export function teamWeek(
  limit,
  days = 8,
  afterShift,
  milkOrders = false,
  cleanup = 'normal',
) {
  let { s } = financed(false)
  const rows = []
  for (let i = 0; i < days; i++) {
    const { closed, ...r } = openRush(s, true, Infinity, 300, null, true, {
      rehire: i > 0,
      earlyCleanup: cleanup === 'self',
      duties: i
        ? []
        : [
            ...(milkOrders ? [['店员订奶']] : []),
            ...(cleanup === 'crew' ? [['店员清皮']] : []),
          ],
      limit,
    })
    assert.equal(closed.phase, 'closed', JSON.stringify(r))
    assert.ok(
      closed.protectCases &&
        closed.history[0].roster.prepper.milkDuty &&
        closed.history[0].roster.prepper.cupOrders,
    )
    if (milkOrders) {
      assert.ok(closed.history[0].roster.prepper.milkOrders)
      assert.equal(
        closed.ledger.caseOrders?.milk ?? 0,
        -(closed.ledger.flows.鲜奶进货 ?? 0) || 0,
      )
    }
    assert.equal(r.wages, -4800)
    if (limit) assert.ok(closed.book.limit === limit && closed.book.paced)
    rows.push({
      day: closed.day,
      served: r.served,
      missed: r.missed,
      errors: r.errors,
      net: r.net,
      cases: (r.cases ?? 0) / 100,
      cartons: r.cartons,
      ...(cleanup !== 'normal'
        ? {
            witnesses: Number(!!closed.ledger.witness),
            lostOffice: Number(closed.ledger.reply?.outcome === '卫生'),
          }
        : {}),
      ...(milkOrders
        ? {
            milk: (closed.ledger.caseOrders?.milk ?? 0) / 100,
            wasteMl: closed.ledger.wasteMilk ?? 0,
          }
        : {}),
    })
    afterShift?.(closed)
    s = closed
  }
  return rows
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  for (const limit of [0, 2, 4, 8]) {
    const rows = teamWeek(
      limit,
      8,
      undefined,
      process.argv.includes('--milk'),
      process.argv.includes('--self')
        ? 'self'
        : process.argv.includes('--crew')
          ? 'crew'
          : 'normal',
    )
    console.log(limit)
    console.table(rows)
    console.log(
      Object.fromEntries(
        Object.keys(rows[0])
          .slice(1)
          .map((k) => [k, rows.reduce((n, r) => n + r[k], 0)]),
      ),
    )
  }
}
