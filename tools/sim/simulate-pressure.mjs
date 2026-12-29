import { readFileSync } from 'node:fs'
import { openRush } from './simulate-open.mjs'
import { pathToFileURL } from 'node:url'

import { aisleWalk } from './simulate-aisle.mjs'
export function compareWalk(previous, modes = [0, 3, -1, -2, -3]) {
  return modes.flatMap((timed) =>
    [false, true].map((prepare) => {
      const walk = aisleWalk()
      const {
        closed: s,
        served,
        missed,
        net,
        remaining,
      } = openRush(previous, true, Infinity, 300, null, true, {
        rehire: true,
        timed,
        prepare,
        walk,
      })
      return {
        prepare,
        budget: s.book.secondsPerCup,
        metres: walk.metres(),
        served,
        missed,
        net,
        remaining,
        phase: s.phase,
        rejected: s.history[0].diverted?.cups ?? 0,
      }
    }),
  )
}
// Keep day 11 comparisons paired even when earlier shifts change repeat orders.
// Full-career paths still start from scratch in simulate-team.mjs.
export function previousShift() {
  const file = new URL('../../fixtures/day10-4ce7b09.json', import.meta.url)
  return JSON.parse(readFileSync(file, 'utf8'))
}
export function compareDeadlines(previous) {
  return [undefined, 0, 1, 2, 3, -1, -2, -3].map((timed) => {
    const { closed: s, ...r } = openRush(
      previous,
      true,
      Infinity,
      300,
      null,
      true,
      { rehire: true, timed },
    )
    const d = s.history[0]
    return {
      screen: !!s.prepPage,
      budget: s.book.secondsPerCup,
      served: r.served,
      missed: r.missed,
      net: r.net,
      remaining: r.remaining,
      rejected: d.diverted?.cups ?? 0,
      late: d.lateByKind,
      admission: d.timedIntake?.[s.book.secondsPerCup],
    }
  })
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const previous = previousShift()
  console.log(compareDeadlines(previous))
  console.table(compareWalk(previous))
  console.table(compareCleanup(previous))
}

// Keep the same starting history for all three cleanup policies. Only
// compare the following invitation, before a new day's demand diverges.
export function compareCleanup(previous, timed = -1) {
  return ['normal', 'self', 'crew'].map((cleanup) => {
    const walk = aisleWalk()
    const {
      closed: s,
      served,
      missed,
      net,
    } = openRush(previous, true, Infinity, 300, null, true, {
      rehire: true,
      timed,
      walk,
      earlyCleanup: cleanup === 'self',
      duties: cleanup === 'crew' ? [['店员清皮']] : [],
    })
    const { reply, witness } = s.ledger
    return {
      cleanup,
      phase: s.phase,
      served,
      missed,
      net,
      metres: walk.metres(),
      seen: witness?.orders ?? 0,
      first: witness?.id,
      organiser: witness?.admin ? witness.id : witness?.office?.id,
      order: reply?.id,
      paid: reply?.paid,
      outcome: reply?.outcome,
      next: reply?.next,
    }
  })
}
