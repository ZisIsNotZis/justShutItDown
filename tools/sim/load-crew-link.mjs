// Same commands and station path for both policies. Simulate an ordered
// downlink with bounded throughput and a pose echo every 50 ms. Input is
// replayed from authoritative state; this cannot estimate human reaction.
import assert from 'node:assert/strict'
import { asSeat } from '../../src/coop.js'
import { worldStream, receiver } from '../../src/sync.js'
import { trackPlaces } from '../../src/occupancy.js'
import { runGroup } from './simulate-crew-group.mjs'

function lane(paced, seat) {
  const stream = worldStream(true, true, paced)
  const view = {},
    receive = receiver(),
    acks = [],
    delays = []
  const arriving = [],
    ages = [],
    actions = []
  let shown
  let tail = 0,
    bytes = 0,
    skipped = 0,
    last = 0,
    gap = 0
  return {
    feed(now, world, action, expected) {
      // Sample freshness on every tick, including the ones with no packet.
      if (!action) {
        while (arriving.length && arriving[0].arrival <= now)
          shown = arriving.shift().source
        if (shown != null) ages.push(now - shown)
      }
      while (acks.length && acks[0].at <= now)
        stream.acknowledge(acks.shift().frame)
      if (!action && !stream.ready()) {
        skipped++
        return
      }
      const raw = stream.encode(world, seat, '上工', undefined, action)
      if (!raw) return
      const data = JSON.parse(raw)
      receive(view, data)
      assert.deepEqual(view, expected)
      // Fast seat always has headroom. Slow seat alternates between
      // 15 seconds at 6 kB/s and 45 seconds at 32 kB/s.
      const size = Buffer.byteLength(raw)
      bytes += size
      tail = Math.max(tail, now)
      let left = size
      while (left > 0) {
        const phase = tail % 60000
        const rate = seat && phase < 15000 ? 6 : 32
        const span = (phase < 15000 ? 15000 : 60000) - phase
        const cost = Math.min(span, left / rate)
        tail += cost
        left = Math.max(0, left - cost * rate - 1e-7)
      }
      const arrival = tail + 60
      arriving.push({ arrival, source: now })
      if (action) actions.push(arrival - now)
      delays.push(arrival - now)
      if (last) gap = Math.max(gap, arrival - last)
      last = arrival
      if (paced && data.frame != null)
        acks.push({ at: Math.ceil(arrival / 50) * 50 + 60, frame: data.frame })
    },
    report() {
      const p99 = (a) =>
        Math.round(a.sort((x, y) => x - y)[Math.ceil(0.99 * a.length) - 1])
      const packet = p99(delays)
      return {
        seat,
        paced,
        frames: delays.length,
        skipped,
        bytes,
        p99: packet,
        action99: p99(actions),
        age99: p99(ages),
        peak: Math.round(delays.at(-1)),
        gap: Math.round(gap),
        served: view.served,
      }
    },
  }
}
const lanes = [0, 1].map((i) => [lane(false, i), lane(true, i)])
const places = trackPlaces()
let now = 0
function sample(s, action) {
  const revisions = places.snapshot(s)
  for (const seat of [0, 1])
    asSeat(s, seat, () => {
      const state = { ...s, revisions, poseAck: now / 50 }
      const expected = JSON.parse(JSON.stringify(state))
      for (const l of lanes[seat]) l.feed(now, state, action, expected)
    })
}
const { s } = runGroup(100, {
  auto: true,
  observe(s) {
    now += 50
    sample(s, false)
  },
  afterCommand(s) {
    sample(s, true)
  },
})
sample(s, true)
const rows = lanes.flat().map((l) => l.report())
console.log(JSON.stringify(rows, null, 2))
assert.equal(s.served, 100)
assert.ok(rows.every((r) => r.served === 100))

assert.ok(rows[3].age99 < rows[2].age99)
assert.ok(rows[3].action99 < rows[2].action99)
