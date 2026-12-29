import { previousShift } from './simulate-pressure.mjs'
import { relayShift } from './simulate-booking-relay.mjs'

// Same opening save, timed intake, crew, equipment and walking model.
// Change only how the guide handles incoming two-to-four cup orders.
const previous = previousShift()
const results = []
for (const timed of [-2, -3]) {
  for (const shortStage of [false, 'left', 'right']) {
    let shortRuns = 0,
      rows = 0,
      rescued = 0
    const r = relayShift(previous, timed, true, {
      shortStage,
      afterAction(s, id, line) {
        if (line.includes('按签只取') && s.hands[0]?.tool === '五连杯')
          shortRuns++
        if (line.includes('边排边贴') && [3, 8].includes(id)) rows++
        if (line.includes('先揭废签') && !s.slots[id]) rescued++
      },
    })
    results.push({
      seconds: r.budget,
      row: shortStage || 'single',
      shortRuns,
      rows,
      rescued,
      served: r.served,
      missed: r.missed,
      net: r.net,
      metres: Math.round(r.walk),
      end: r.time,
      errors: r.errors,
    })
  }
}
console.table(results)
