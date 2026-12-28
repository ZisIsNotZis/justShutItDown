import { previousShift } from './simulate-pressure.mjs'
import { openRush } from './simulate-open.mjs'
import { aisleWalk } from './simulate-aisle.mjs'
import { pathToFileURL } from 'node:url'
export function comparePot(previous, timed = -1) {
  return [null, 'stir', 'lift'].map((pot) => {
    const walk = aisleWalk()
    const lifts = new Set(),
      batches = new Set()
    let ready = 0,
      stage,
      wait = 0,
      at = 0
    const {
      closed: s,
      served,
      missed,
      net,
    } = openRush(previous, true, Infinity, 300, null, true, {
      rehire: true,
      prepare: true,
      timed,
      walk,
      pot,
      observe(s, id, line) {
        const p = s.kitchen.pot
        if (p.stage === 'drain') lifts.add(p.end)
        if (p.stage === 'boiling') batches.add(p.end)
        if (stage !== 'ready' && p.stage === 'ready') ready++
        if (at) wait += s.time - at
        at = /等珍珠/.test(line) ? s.time : 0
        stage = p.stage
      },
    })
    return {
      timed,
      pot,
      served,
      missed,
      net,
      walk: walk.metres(),
      lifts: lifts.size,
      batches: batches.size,
      ready,
      wait: +wait.toFixed(2),
      waste: s.history[0].wastePearls || 0,
      installed: !!s.pearlLift,
    }
  })
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const prev = previousShift()
  for (const timed of [-1, -2, -3]) console.table(comparePot(prev, timed))
}
