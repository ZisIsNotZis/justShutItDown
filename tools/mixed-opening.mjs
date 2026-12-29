// Frozen at the first service observation on day ten of the crewMonth
// campaign at 3c0b2d2. No cash, positions or timing changes for rule runs.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { room } from '../src/coop.js'
import { crewWalk } from './crew-walk.mjs'
import { rush } from './sim/simulate-crew.mjs'
export function reservations() {
  return room(
    JSON.parse(
      gunzipSync(
        readFileSync(new URL('../docs/data/mixed-opening.json.gz', import.meta.url)),
      ),
    ),
  )
}
export function replay(pace, reverse) {
  const startState = reservations(),
    walk = crewWalk()
  const groups = startState.book.queue.filter((o) => o.items)
  const party = startState.book.queue.find((o) => o.admin)
  const { log, s } = rush({
    startState,
    walk,
    pace: [pace, pace],
    reverse,
    throughClose: true,
    cleanup: true,
  })
  return {
    pace,
    reverse,
    served: s.served,
    missed: s.ledger.missed,
    errors: s.ledger.errors,
    short: groups.map((o) => o.left),
    party: party.left,
    time: Math.round(s.time),
    money: s.money,
    actions: log.length,
  }
}
if (import.meta.main) {
  for (const pace of [0.3, 0.45, 0.6])
    for (const reverse of [false, true])
      console.log(JSON.stringify(replay(pace, reverse)))
}
