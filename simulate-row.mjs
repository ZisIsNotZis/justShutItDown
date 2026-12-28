// Compare the same office order with and without a separate handoff row.
// Action clocks are simulated. No walking, aiming or rendering is charged.
import { rush } from './simulate-guided-rush.mjs'
import { pathToFileURL } from 'node:url'
export function rowShift(zone, stage, pace = 0.3, sweepSeconds = 0.22) {
  const team = zone != null
  let overlap = false
  const r = rush(
    100,
    'auto',
    pace,
    true,
    zone,
    team,
    undefined,
    false,
    undefined,
    {
      stage,
      sweepSeconds,
      observe(s, id, text) {
        if (text.includes('阿满接这排')) overlap = true
      },
    },
  )
  return {
    zone,
    stage,
    pace,
    sweepSeconds,
    overlap,
    served: r.served,
    staff: r.staff,
    errors: r.errors,
    missed: r.missed,
    rows: r.rows,
    prints: r.prints,
    relay: r.relayCups,
    seconds: r.t,
  }
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const table = []
  for (const zone of [0, 1, 2, 3])
    for (const side of ['left', 'right']) table.push(rowShift(zone, side))
  for (const pace of [0.3, 0.5, 0.8, 1])
    for (const side of [false, 'left'])
      table.push(rowShift(undefined, side, pace))
  console.table(table)
}
