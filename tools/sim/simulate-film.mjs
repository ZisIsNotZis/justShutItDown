import assert from 'node:assert/strict'
import { fresh, act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'

// The upstream station supplies labelled cold tea. Stop timing at handoff.
function run(film, cadence) {
  const s = fresh()
  s.money = 220
  for (const id of ['摇茶机', '装压盖', ...(film ? ['改装封膜'] : [])])
    act(s, id, 0)
  let loads = 0
  for (let n = 1; n <= 50; n += 2) {
    for (const [h, bin] of ['左盖仓', '右盖仓'].entries()) {
      if (s.shaker.feed[11 + h]) continue
      const hand = film ? 1 : h
      for (const action of [film ? '压盖开关' : '封杯', bin]) {
        act(s, action, hand)
        tick(s, cadence)
        loads++
      }
      assert.ok(s.shaker.feed[11 + h])
    }
    s.hands = [n, n + 1].map((i) => ({
      ...cup(),
      tea: 380,
      until: 220,
      label: { id: 1, n: i, qty: 50, drink: 'jasmine', sugar: 0, ice: false },
    }))
    act(s, '双放11', 0)
    assert.ok(s.shaker.jobs[11] && s.shaker.jobs[12])
    while (s.shaker.jobs[11] || s.shaker.jobs[12]) {
      tick(s, 0.01)
      assert.ok(s.time < 200)
    }
    act(s, '双取11', 0)
    assert.ok(s.hands.every((c) => c?.lid && !!c.film === film))
    s.hands = [null, null]
    tick(s, cadence)
  }
  return { film, cadence, loads, seconds: +s.time.toFixed(2) }
}
console.table([0.3, 0.65].flatMap((t) => [run(false, t), run(true, t)]))
