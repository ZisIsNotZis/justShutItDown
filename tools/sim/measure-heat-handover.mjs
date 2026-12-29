import { warmRelay } from './simulate-warm-relay.mjs'
import assert from 'node:assert/strict'
const rows = []
for (const base of ['红茶奶', '茉莉奶', '茉莉']) {
  for (const pace of [0.3, 0.5, 0.7]) {
    for (const duty of [false, true]) {
      let shop
      const run = warmRelay(
        base !== '茉莉',
        duty,
        pace,
        (s) => {
          shop = s
        },
        base === '红茶奶',
        true,
      )
      assert.equal(run.served, 12)
      assert.equal(shop.ledger.errors, 0)
      rows.push({
        base,
        pace,
        duty,
        ...run,
        sales: shop.ledger.flows.售茶,
        jasmine: Math.round(shop.tea),
        black: shop.blackPot?.ml ?? 0,
      })
    }
  }
}
console.log(JSON.stringify(rows, null, 2))
