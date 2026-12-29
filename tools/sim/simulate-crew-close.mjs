import assert from 'node:assert/strict'
import { serviceDay } from './simulate-crew-group.mjs'
import { closingGuide } from '../../src/closing-guide.js'
import { tick } from '../../src/shop.js'
import { room, asSeat, command } from '../../src/coop.js'
import { crewWalk } from '../crew-walk.mjs'
import { tasks } from '../../src/hygiene.js'

const reload = (s) => room(JSON.parse(JSON.stringify(s)))
export function cleanDown(
  world,
  { pace = [0.3, 0.3], reverse = false, restore = false, observe } = {},
) {
  let s = world
  assert.equal(s.book.queue.length, 0)
  const walk = crewWalk(),
    start = s.time,
    ready = [0, 0],
    log = []
  let restored = false
  for (let i = 0; i < 2400 && s.phase !== 'closed'; i++) {
    const hints = [0, 1].map((a) =>
      asSeat(s, a, () =>
        closingGuide(s, undefined, true, false, false, false, a),
      ),
    )
    observe?.(s, hints)
    for (const a of reverse ? [1, 0] : [0, 1]) {
      const [id, t] = hints[a]
      if (
        id == null ||
        ready[a] > s.time + 1e-7 ||
        !walk.approach(s, a, id, 0.05)
      )
        continue
      log.push([a, id, command(s, a, { id, h: +t.startsWith('右键') })])
      if (s.phase === 'closed') break
      ready[a] = s.time + pace[a]
    }
    if (
      restore &&
      !restored &&
      s.partner.hands.some((c) => c?.tool === '糖嘴')
    ) {
      s = reload(s)
      restored = true
    }
    if (s.phase !== 'closed') tick(s, 0.05, undefined, true)
  }
  assert.equal(s.phase, 'closed', JSON.stringify([tasks(s), log.slice(-5)]))
  assert.equal(s.history[0].cups, world.served)
  const end = s.time
  s = reload(s)
  assert.equal(s.phase, 'closed')
  command(s, 0, { id: '次日', h: 0 })
  assert.equal(s.day, world.day + 1)
  assert.equal(s.phase, 'prep')
  return { s, log, restored, seconds: +(end - start).toFixed(2), walk }
}
if (import.meta.main) {
  for (const auto of [true, false])
    for (const [limit, cleanup] of [
      [4, false],
      [4, true],
      [8, false],
      [0, false],
    ]) {
      const { s, log } = serviceDay({ auto, limit, cleanup })
      console.log({
        auto,
        limit,
        cleanup,
        bags: log.filter((x) => x[2] === '扎袋').length,
        flies: s.ledger.witness?.orders ?? 0,
        longWait: s.ledger.reputation?.久等,
      })
      const result = cleanDown(s, { restore: true })
      console.log(
        auto,
        limit,
        result.seconds,
        result.walk.metres.map(Math.round),
        result.s.history[0].cups,
        result.s.day,
        result.restored,
        tasks(result.s),
      )
    }
}
