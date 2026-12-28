import { openRush } from './simulate-open.mjs'
import { previousShift } from './simulate-pressure.mjs'
import { aisleWalk } from './simulate-aisle.mjs'
const first = previousShift()
let s = first
for (const timed of [-1, -2, -3, -1, -2, -3]) {
  const yesterday = s
  for (const policy of process.argv.includes('--wait')
    ? [0, 'protect', 60]
    : [0, 15, 30, 60]) {
    const margin = policy === 'protect' ? 0 : policy
    const { closed: d, stuck } = openRush(
      yesterday,
      true,
      Infinity,
      300,
      null,
      true,
      {
        rehire: true,
        prepare: true,
        walk: aisleWalk(),
        timed,
        margin,
        pot: 'lift',
        alternate: true,
        duties: [
          ...(yesterday.day === 11 ? [['店员清皮']] : []),
          ...(policy === 'protect' ? [['保口碑', 1]] : []),
        ],
      },
    )
    if (d.phase !== 'closed') throw Error(JSON.stringify(stuck))
    const l = d.history[0]
    console.log(
      d.day,
      d.book.secondsPerCup,
      policy,
      l.cups,
      l.missed,
      l.net,
      l.timeAway?.cups || 0,
      Object.values(l.timedIntake || {})[0]?.buffered || 0,
      ...(process.argv.includes('--wait')
        ? [
            l.reputation?.久等 ?? 0,
            Object.values(l.timedIntake || {})[0]?.waitAway ?? 0,
          ]
        : []),
    )
    if (!policy) s = d
  }
}
