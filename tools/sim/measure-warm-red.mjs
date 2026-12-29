import { warmRelay } from './simulate-warm-relay.mjs'
import assert from 'node:assert/strict'

// Input interval excludes waits and travel. Record attempts, including
// retries. Common start after both bases are ready, before pearl cooking.
const rows = []
for (const pace of [0.3, 0.5, 0.7]) {
  for (const duty of [false, true]) {
    let shop
    const run = warmRelay(true, duty, pace, (s) => { shop = s }, true)
    assert.equal(run.served, 12)
    assert.equal(shop.ledger.errors, 0)
    assert.equal(shop.ledger.flows.售茶, 12800)
    rows.push({
      pace, duty, ...run,
      redLeft: shop.blackPot.ml,
      jasmineLeft: Math.round(shop.tea),
      salesCents: shop.ledger.flows.售茶,
      errors: shop.ledger.errors,
    })
  }
}
console.log(JSON.stringify(rows, null, 2))
