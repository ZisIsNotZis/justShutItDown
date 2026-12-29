import assert from 'node:assert/strict'
import { asSeat, room } from '../../src/coop.js'
import { deliveredShop, act, tick } from '../../src/shop.js'
import { guide, focusTicket } from '../../src/guide.js'
import { pairContext, pairAdvice } from '../../src/crew-guide.js'
import { tapRate } from '../../src/brew.js'

import { pearlIntent, potClick } from '../../src/pearl-source.js'
import { teaRackIntent } from '../../src/tea-stock.js'

// Snapshot before either seat commits its action in this frame.
export function stationIntents(s, hints) {
  return hints.map(([id, text], seat) =>
    asSeat(s, seat, () => {
      const hand = +text.startsWith('右键')
      const target = potClick(s, id, hand)
      return {
        ...(target !== id ? { id: target } : {}),
        teaRack: teaRackIntent(s, id, hand),
        pearlBatch: pearlIntent(s, target),
      }
    }),
  )
}
export function prompt(
  s,
  seat,
  active = true,
  continuous = false,
  cleanup = false,
  early = true,
) {
  return asSeat(s, seat, () => {
    const owner = active ? seat : null
    const pair = pairContext(s, owner, continuous, early)
    const focus = focusTicket(s, continuous, pair)
    const advice = guide(
      s,
      focus,
      undefined,
      continuous,
      early,
      ...Array(4),
      cleanup && seat === 0,
      false,
      pair,
    )
    return pairAdvice(s, pair, advice, focus)
  })
}
export function firstShift(stopAtPad = false, slowSeat = -1, interval = 1, setup) {
  let s = room(deliveredShop(3))
  setup?.(s)
  assert.equal(prompt(s, 1, false)[0], '烧水机')
  const log = [[], []]
  for (let i = 0; i < 60 * interval && !s.served; i++) {
    const hints = [prompt(s, 0), prompt(s, 1)]
    if (hints[0][0] != null)
      assert.notEqual(
        hints[0][0],
        hints[1][0],
        JSON.stringify({ i, slowSeat, interval, hints, hands: s.hands }),
      )
    for (const [seat, [id, text]] of hints.entries()) {
      if (seat === slowSeat && i % interval && !s.open) continue
      if (id == null || /^(浸泡中|等绿灯)/.test(text)) continue
      log[seat].push(id)
      asSeat(s, seat, () => act(s, id, +text.startsWith('右键')))
    }
    if (s.open) tick(s, 300 / tapRate(s))
    else tick(s, 1)
    if (i === 4) s = room(JSON.parse(JSON.stringify(s)))
    if (s.slots[1]?.fruit && !s.slots[1].tea) {
      assert.equal(prompt(s, 0, false)[0], '茶阀')
      assert.ok(s.slots[1].label && Number.isFinite(s.slots[1].until))
      if (stopAtPad) return { s, log }
    }
  }
  assert.ok(!stopAtPad)
  return { s, log }
}
