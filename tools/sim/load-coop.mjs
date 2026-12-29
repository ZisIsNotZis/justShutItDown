import assert from 'node:assert/strict'
import { encoder, receiver } from '../../src/sync.js'
import { room, asSeat, command } from '../../src/coop.js'
import { open } from './simulate-office.mjs'
import { rush } from './simulate-crew.mjs'
import { crewWalk } from '../crew-walk.mjs'
import { clearOldMelons, resetStations } from '../../src/simulate-prep.js'
import { trackPlaces } from '../../src/occupancy.js'
const places = trackPlaces()
const s = room()
const send = [encoder(true, true), encoder(true, true)],
  receive = [receiver(), receiver()],
  views = [{}, {}]
let full = 0,
  delta = 0,
  frames = 0
// The still control freezes only the transmitted poses. Use the same
// movement, reach checks, collisions and actions in both runs.
const still = process.argv.includes('--still')
  ? structuredClone(s.positions)
  : null
let rejoined = false
function sample() {
  if (!rejoined && s.served >= 50) {
    send[1] = encoder(true, true)
    rejoined = true
  }
  const revisions = places.snapshot(s)
  for (const seat of [0, 1])
    asSeat(s, seat, () => {
      const peer = '上工'
      const snapshot = { ...s, positions: still ?? s.positions, revisions }
      const old = JSON.stringify({ s: snapshot, seat, peer })
      const text = send[seat](snapshot, seat, peer)
      full += Buffer.byteLength(old)
      if (text) {
        delta += Buffer.byteLength(text)
        receive[seat](views[seat], JSON.parse(text))
      }
      assert.deepEqual(views[seat], JSON.parse(old).s)
      frames++
    })
}
const [a, b] = [0, 1].map((seat) => (id, h = 0) => {
  const msg = command(s, seat, { id, h })
  assert.doesNotMatch(String(msg), /太远|工位挪过/, id)
  sample()
})
// Populate the actual history schema before seeding the contract.
s.money = 270
s.ledger.opening = 27000
for (let i = 0; i < 30; i++) {
  clearOldMelons(s)
  resetStations(s)
  a('打烊')
  assert.equal(s.phase, 'closed')
  b('次日')
  assert.equal(s.day, i + 2)
}
assert.equal(s.money, 30)
assert.equal(s.ledger.opening, 3000)
s.book.visits = 5
s.book.contracts = 2
open(s)
assert.equal(s.book.queue[0].qty, 100)
rush({ startState: s, walk: crewWalk(), pace: [0.45, 0.45], observe: sample })
sample()
assert.ok(rejoined)
assert.equal(s.served, 100)
assert.equal(s.ledger.errors + s.ledger.missed, 0)
assert.deepEqual(s.ledger.flows, {
  茶底: -3000,
  订瓜: -8000,
  杯材: -3000,
  打包袋: -625,
  售茶: 70000,
})
assert.equal(s.money, 30 + 700 - 30 - 80 - 30 - 6.25)
assert.equal(s.history.length, 30)
assert.equal(s.book.queue.length, 0)
assert.ok(delta < full)
console.log({ frames, full, delta, served: s.served, time: s.time })
