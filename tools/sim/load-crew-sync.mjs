import assert from 'node:assert/strict'
import { asSeat } from '../../src/coop.js'
import { trackPlaces } from '../../src/occupancy.js'
import { runGroup } from './simulate-crew-group.mjs'
import { encoder, merge, receiver } from '../../src/sync.js'

// Compare three codecs on the same physical shift. No transport headers,
// rendering or simulated browser input. Each seat owns its own baseline.
function stream(compact, spans = false) {
  const receive = spans ? receiver() : merge
  let decodeMs = 0,
    edits = 0
  const view = {},
    sizes = []
  let send = encoder(compact, spans),
    resets = 0,
    bytes = 0,
    elapsed = 0
  return {
    reconnect() {
      send = encoder(compact, spans)
    },
    sample(world, seat, expected) {
      const t = performance.now()
      const raw = send(world, seat, '上工')
      elapsed += performance.now() - t
      if (raw) {
        const n = Buffer.byteLength(raw)
        bytes += n
        sizes.push(n)
        const begin = performance.now()
        const frame = JSON.parse(raw)
        if (frame.s) resets++
        receive(view, frame)
        decodeMs += performance.now() - begin
        if (frame.edits) edits++
      }
      assert.deepEqual(view, expected)
    },
    report() {
      sizes.sort((a, b) => a - b)
      return {
        frames: sizes.length,
        edits,
        decodeMs: Math.round(decodeMs),
        bytes,
        full: resets,
        p99: sizes[Math.floor(0.99 * sizes.length)],
        max: sizes.at(-1),
        encodeMs: Math.round(elapsed),
      }
    },
  }
}

const seats = [0, 1].map(() => [
  stream(false),
  stream(true),
  stream(true, true),
])
const places = trackPlaces()
let ticks = 0,
  rejoined = false
const { s, seconds } = runGroup(100, {
  auto: true,
  observe(world) {
    ticks++
    if (!rejoined && world.served >= 50) {
      for (const codec of seats[1]) codec.reconnect()
      rejoined = true
    }
    const revisions = places.snapshot(world)
    for (const seat of [0, 1]) {
      // A congested socket skips sends, including deletions and hand changes.
      if (seat === 1 && ticks % 23 < 4) continue
      asSeat(world, seat, () => {
        const snapshot = {
          ...world,
          revisions,
          poseAck: ticks,
          peerQuiet: false,
        }
        const expected = JSON.parse(JSON.stringify(snapshot))
        for (const codec of seats[seat]) codec.sample(snapshot, seat, expected)
      })
    }
  },
})
assert.equal(s.served, 100)
assert.ok(rejoined)
console.log({ ticks, seconds, served: s.served })
for (const [seat, streams] of seats.entries()) {
  const [legacy, compact, spans] = streams.map((x) => x.report())
  console.log({ seat, legacy, compact, spans })
  assert.equal(compact.full, seat + 1)
  assert.ok(compact.bytes < legacy.bytes)
  assert.equal(spans.full, compact.full)
  assert.ok(spans.p99 < compact.p99)
  assert.ok(spans.edits > 0 && spans.bytes < compact.bytes)
}
