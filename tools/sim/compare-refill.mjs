import { continuous } from './simulate-continuous.mjs'
import { act } from '../../src/shop.js'
import { feedPrice, feedSize } from '../../src/lid-feed.js'
import { shakerPrice } from '../../src/shaker.js'
import assert from 'node:assert/strict'
function shift(seed, machine) {
  let shop
  const tally = { loads: 0, during: 0, manual: 0, shakes: 0, idle: 0 }
  const setup = (s) => {
    shop = s
    if (machine) {
      // Equal cash after installation. No profitability inference from this trial.
      s.money += feedPrice + shakerPrice
      s.ledger.opening += (feedPrice + shakerPrice) * 100
      for (const target of [
        '摇茶机',
        '装压盖',
        '封杯',
        '左盖仓',
        '封杯',
        '右盖仓',
      ])
        act(s, target, 0)
    }
  }
  const result = continuous(
    seed,
    2,
    true,
    (s, id, line) => {
      if (id === '左盖仓' || id === '右盖仓') {
        tally.loads++
        if (Object.keys(s.shaker.jobs).length) tally.during++
      }
      if (id === '封杯' && line.includes('压紧')) tally.manual++
      if (line.includes('摇匀茶奶') || line.includes('摇出泡沫')) tally.shakes++
      if (line.includes('等夹具松开')) tally.idle += 0.1
    },
    true,
    setup,
  )
  if (machine) {
    const feed = shop.shaker.feed
    assert.equal(
      feed.finished + feed[11] + feed[12],
      feedSize * (2 + tally.loads),
    )
  }
  return {
    cups: result.cups,
    missed: result.missed,
    errors: result.errors,
    auto: shop.shaker?.feed.finished ?? 0,
    ...tally,
  }
}
for (const machine of [false, true]) {
  const totals = {}
  for (let seed = 0; seed < 32; seed++) {
    const row = shift(seed, machine)
    for (const [k, v] of Object.entries(row)) totals[k] = (totals[k] || 0) + v
  }
  totals.idle = +totals.idle.toFixed(1)
  console.log({ machine, ...totals })
}
