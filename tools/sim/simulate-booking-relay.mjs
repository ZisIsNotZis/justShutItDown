import { openRush } from './simulate-open.mjs'
import { aisleWalk } from './simulate-aisle.mjs'
import { previousShift } from './simulate-pressure.mjs'
import { pathToFileURL } from 'node:url'
export function relayShift(previous, timed, alternate, options = {}) {
  const walk = aisleWalk()
  let waiting = 0,
    last,
    overlap = 0,
    early = 0,
    finish = 0,
    pulls = 0
  const {
    closed: s,
    remaining,
    served,
    missed,
    net,
    errors,
    stuck,
    time,
  } = openRush(previous, true, Infinity, 300, null, true, {
    rehire: true,
    prepare: true,
    walk,
    timed,
    pot: 'lift',
    alternate,
    ...options,
    observe(s, id, line) {
      if (last != null) waiting += s.time - last
      const booked = s.book.queue.some((o) => o.pickupAt != null)
      last = booked && line.startsWith('定量阀会自停') ? s.time : null
      if (booked) finish = s.time
      if (s.open && s.hands[0]?.label && id === '封杯') overlap++
      if (line.includes('趁接茶取下')) early++
      if (line.includes('对准取餐牌按')) pulls++
    },
  })
  if (remaining || s.phase !== 'closed')
    throw Error(JSON.stringify({ timed, alternate, options, remaining, stuck }))
  return {
    budget: s.book.secondsPerCup ?? 0,
    alternate,
    served,
    missed,
    net,
    walk: walk.metres(),
    waiting: +waiting.toFixed(1),
    finish: +finish.toFixed(1),
    time,
    overlap,
    early,
    pulls,
    waste: Math.round(s.ledger.wasteTea),
    fruit: s.ledger.wasteFruit,
    withdrawn: s.ledger.earlyFruitWaste ?? 0,
    errors,
  }
}
export function compareRelay(previous, timed = -3, options = {}) {
  return [false, true].map((alt) => relayShift(previous, timed, alt, options))
}
export function crewRoute(mask) {
  const equipment = mask & 1 ? ['自动提篮', '备桶提篮器', '装预投仓'] : []
  const duties = [
    ...(mask & 1 ? [['店员管茶'], ['店员管茶', 1]] : []),
    ...(mask & 2 ? [['店员装袋']] : []),
    ...(mask & 4 ? [['店员奶糖', 1]] : []),
  ]
  return { equipment, duties }
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const prev = previousShift()
  console.table(
    [-3, -2, -1, 3, 0].flatMap((timed) => compareRelay(prev, timed)),
  )
  if (process.argv.includes('--crew'))
    for (let i = 1; i < 8; i++)
      console.table(compareRelay(prev, -3, crewRoute(i)))
  if (process.argv.includes('--layout'))
    for (const near of [false, true])
      for (let i = 0; i < 16; i++) {
        const equipment = [
          '急单先印',
          '自动提篮',
          '装洗棒座',
          '备桶提篮器',
        ].filter((_, k) => (i >> k) & 1)
        console.log(
          { near, equipment },
          relayShift(prev, -3, true, { near, equipment }),
        )
      }
}
