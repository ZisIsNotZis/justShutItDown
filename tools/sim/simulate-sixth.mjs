import { sixthMorning, tomorrow } from '../red-regular.mjs'
import { restore } from '../../src/shop.js'
import { redRush } from './simulate-red.mjs'
export function sixthRoutes(limitWater = false) {
  const day = sixthMorning(),
    rows = []
  for (const reach of [0, 0.35, 0.75, 1.25]) {
    for (const [manual, delegate] of [
      [false, false],
      [true, false],
      [true, true],
    ]) {
      const s = restore(structuredClone(day))
      const {
        time,
        walked,
        staffWalk,
        actions,
        tea,
        served,
        sales,
        errors,
        waste,
        lifted,
      } = redRush({
        returning: s,
        limitWater,
        manual,
        delegate,
        reach,
        paired: true,
        dual: true,
        pads: 5,
        rolling: true,
      })
      const beforeClose = s.money
      const next = tomorrow(structuredClone(s))
      const receipt = next.history[0]
      rows.push({
        reach,
        manual,
        delegate,
        time: +time.toFixed(1),
        walked: +walked.toFixed(1),
        staffWalk: +staffWalk.toFixed(1),
        actions,
        tea: Math.round(tea),
        served,
        sales,
        errors,
        waste,
        lifted,
        shelved: s.prepper?.milkShelved ?? 0,
        ordered: s.ledger.caseOrders?.milk ?? 0,
        beforeClose,
        nextDay: next.day,
        drained: receipt.drainedWater,
        bill: -receipt.flows.烧水费,
        balance: next.money,
      })
    }
  }
  return rows
}
if (import.meta.main)
  console.table(sixthRoutes(process.argv.includes('--limit')))
