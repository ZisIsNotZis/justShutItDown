import assert from 'node:assert/strict'
import { rush } from './simulate-crew.mjs'
import { serviceDay } from './simulate-crew-group.mjs'
import { cleanDown } from './simulate-crew-close.mjs'
import { prompt, stationIntents } from './simulate-pair-opening.mjs'
import { firstBatch } from '../../src/opening-note.js'
import { command, room } from '../../src/coop.js'
import { crewWalk } from '../crew-walk.mjs'
import { tick } from '../../src/shop.js'

export function reopen(
  s,
  { pace = [0.45, 0.45], reverse = false, restore = false, observe } = {},
) {
  const walk = crewWalk(),
    ready = [0, 0],
    log = []
  const expected = firstBatch(s).office
  let reloaded = false
  assert.equal(s.phase, 'prep')
  for (let i = 0; i < 2500 && s.phase === 'prep'; i++) {
    const hints = [0, 1].map((a) => prompt(s, a, true, true))
    observe?.(s, hints)
    const intents = stationIntents(s, hints)
    for (const a of reverse ? [1, 0] : [0, 1]) {
      const [id, t] = hints[a]
      if (t.startsWith('等搭档搬箱')) {
        walk.approach(s, a, id, 0.05)
        continue
      }
      if (
        id == null ||
        /^(等|浸泡中|滤篮正在)/.test(t) ||
        ready[a] > s.time ||
        !walk.approach(s, a, id, 0.05)
      )
        continue
      log.push([a, id, command(s, a, { id, ...intents[a], h: +t.startsWith('右键') })])
      ready[a] = s.time + pace[a]
    }
    if (restore && !reloaded && s.brew) {
      s = room(JSON.parse(JSON.stringify(s)))
      reloaded = true
    }
    tick(s, 0.05, undefined, true)
  }
  assert.equal(
    s.phase,
    'service',
    JSON.stringify([log.slice(-3), prompt(s, 0), prompt(s, 1)]),
  )
  assert.ok(s.tea > 0 && s.melon > 0)
  assert.equal(s.book.queue.find((o) => o.admin)?.qty, expected)
  return { s, walk, log, reloaded }
}

if (import.meta.main) {
  for (const auto of [true, false])
    for (const cleanup of [false, true]) {
      let morning = cleanDown(serviceDay({ auto, cleanup }).s, {
        restore: true,
      }).s
      for (let d = 7; d <= 9; d++) {
        const { s, walk } = reopen(morning, { restore: true })
        const office = s.book.queue.find((o) => o.admin)
        const result = rush({
          startState: s,
          walk,
          throughClose: true,
          pace: [0.45, 0.45],
          cleanup: true,
        })
        console.log(
          auto,
          cleanup,
          d,
          s.served,
          s.ledger.missed,
          s.ledger.errors,
          Math.round(s.time),
          office.qty - office.left,
          office.qty,
          result.log.filter((x) => x[2] === '旧纸板').length,
        )
        morning = cleanDown(s, { restore: true }).s
        assert.equal(morning.day, d + 1)
      }
    }
}
