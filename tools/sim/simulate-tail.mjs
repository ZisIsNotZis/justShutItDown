import { runAccounts } from './simulate-accounts.mjs'
import assert from 'node:assert/strict'
const options = { parallel: true, hold: true }
const base = runAccounts(options).history[0]
const totals = []
for (let tailSeed = 0; tailSeed < 128; tailSeed++) {
  const pair = [true, 'shared', 'scoop'].map((sellRemainder) => {
    const d = runAccounts({ ...options, sellRemainder, tailSeed }).history[0]
    assert.equal(d.errors + d.missed, 0)
    assert.equal(d.water, base.water)
    assert.equal(d.flows.鲜奶进货, base.flows.鲜奶进货)
    assert.equal(d.flows.珍珠, base.flows.珍珠)
    assert.ok(d.cups >= 12 && d.cups <= 15)
    return [
      d.cups - 12,
      d.net - base.net,
      d.wasteMilk,
      d.wasteTea,
      d.wastePearls,
    ]
  })
  totals.push(pair)
}
if (process.argv.includes('--raw')) console.log(JSON.stringify(totals))
else
  for (const i of [0, 1, 2]) {
    const distribution = [0, 0, 0, 0]
    let cents = 0,
      wins = 0
    for (const pair of totals) {
      distribution[pair[i][0]]++
      cents += pair[i][1]
      wins += Number(pair[i][0] > pair[i === 1 ? 0 : 1][0])
    }
    console.log({
      strategy: ['single', 'shared', 'scoop'][i],
      distribution,
      cents,
      wins,
      against: i === 1 ? 'single' : 'shared',
    })
  }
