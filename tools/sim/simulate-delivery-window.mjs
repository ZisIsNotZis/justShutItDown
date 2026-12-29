import { previousShift } from './simulate-pressure.mjs'
import { openRush } from './simulate-open.mjs'
import { aisleWalk } from './simulate-aisle.mjs'
import { deliveryReadout } from '../../src/intake.js'
import { pathToFileURL } from 'node:url'
export function pressureRun(previous, timed, margin, atWarning, react = false) {
  let first = null
  const r = openRush(previous, true, Infinity, 300, null, true, {
    rehire: true,
    prepare: true,
    walk: aisleWalk(),
    timed,
    margin,
    alternate: () => react && first != null,
    observe(s) {
      if (first != null) return
      const d = deliveryReadout(s)
      if (!d?.warning) return
      first = Math.floor(s.time)
      atWarning?.(s, d)
    },
  })
  return {
    budget: r.closed.book.secondsPerCup,
    margin,
    react,
    first,
    served: r.served,
    missed: r.missed,
    net: r.net,
    errors: r.errors,
    remaining: r.remaining,
  }
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const p = previousShift()
  console.table(
    [-2, -3].flatMap((t) =>
      [0, 15, 30, 60].flatMap((m) =>
        [false, true].map((react) => pressureRun(p, t, m, undefined, react)),
      ),
    ),
  )
}
