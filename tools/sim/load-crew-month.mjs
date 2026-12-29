// Exercise large, real receipts without retaining weeks of frame snapshots.
// Sample each transition, each game minute in service, and both sides of
// the second seat's reconnect. These are state checks, not network timing.
import assert from 'node:assert/strict'
import { crewMonth } from './simulate-crew-month.mjs'
import { asSeat } from '../../src/coop.js'
import { encoder, receiver } from '../../src/sync.js'

const views = [{}, {}]
const sends = [encoder(true, true), encoder(true, true)]
const reads = [receiver(), receiver()]
let day,
  phase,
  minute,
  samples = 0,
  rolls = 0,
  full = 0,
  saved = 0,
  peak = 0,
  reconnect = false
const days = []
const results = crewMonth(
  (row) => days.push(row),
  (s) => {
    if (s.day < 7) return
    const slot = Math.floor(s.time / 60)
    if (s.day === day && phase === s.phase && minute === slot) return
    day = s.day
    phase = s.phase
    minute = slot
    if (day === 36 && phase === 'service' && !reconnect) {
      sends[1] = encoder(true, true)
      reads[1] = receiver()
      reconnect = true
    }
    for (const seat of [0, 1])
      asSeat(s, seat, () => {
        const text = sends[seat](s, seat, '上工')
        if (text) {
          const data = JSON.parse(text)
          if (data.s) full++
          if (data.edits?.history) {
            rolls++
            saved +=
              Buffer.byteLength(JSON.stringify(s.history)) -
              Buffer.byteLength(JSON.stringify(data.edits.history))
          }
          reads[seat](views[seat], data)
        }
        samples++
        assert.deepEqual(views[seat], JSON.parse(JSON.stringify(s)))
        peak = Math.max(peak, Buffer.byteLength(JSON.stringify(s.history)))
      })
  },
)
assert.equal(results.length, 30)
assert.ok(reconnect)
assert.equal(full, 3)
assert.equal(rolls, 60)
console.log(
  JSON.stringify({ samples, rolls, full, saved, peak, days }, null, 2),
)
