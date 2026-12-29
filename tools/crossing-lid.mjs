import { staffSpace, carriedCup, reachClearance } from '../src/staff-space.js'
import { crossStart, crewOrder } from './stand-crew.mjs'
import { act, tick } from '../src/shop.js'
import { carryStep, clearance } from '../src/aisle.js'
import assert from 'node:assert/strict'

export function crossing(
  period,
  phase = 0,
  second = false,
  dual = false,
  seconds = 15,
) {
  const s = dual ? crossStart(22, 12, true) : crewOrder()
  let closest = Infinity,
    paired = false,
    contact = 0
  if (!dual) act(s, '接杯区域', 1)
  let p = { x: 1.32, z: 1.36, yaw: 0 },
    q = { x: 3.1, z: 1.95, yaw: 0 }
  let resets = 0,
    last,
    sealed,
    ran = 0
  for (let n = 0; n < seconds * 30 && !s.served; n++) {
    const t = n / 30
    const w = s.staff
    const dest = period
      ? 1.32 + 0.16 * Math.sin((2 * Math.PI * t) / period + phase)
      : 1.75 + 1.1 * Math.sin(1.9 * t + phase)
    const move = (actor, x, other) =>
      carryStep(
        actor,
        {
          ...actor,
          x: actor.x + Math.max(-0.075, Math.min(0.075, x - actor.x)),
        },
        false,
        other,
        staffSpace(s),
      )
    p = move(p, dest, second ? q : null)
    if (second) q = move(q, 2.65 + 1.1 * Math.cos(1.8 * t + phase), p)
    tick(s, 1 / 30, second ? [p, q] : p)
    for (const a of second ? [p, q] : [p])
      assert.ok(Math.hypot(w.x - a.x, w.z - a.z) >= clearance - 1e-7)
    if (w.walking) {
      if (w.hands.every((c) => c?.label)) paired = true
      for (let h = 0; h < 2; h++) {
        if (!w.hands[h]?.label) continue
        assert.ok(Number.isFinite(w.carryYaw))
        const { x, z } = carriedCup(w, h)
        for (const a of second ? [p, q] : [p]) {
          const d = Math.hypot(a.x - x, a.z - z)
          if (d < reachClearance - 1e-7) contact++
          closest = Math.min(closest, d)
        }
      }
    }
    if (last && w.walking) resets++
    last = w.progress && w.task === '封杯'
    if (!sealed && w.hands[1]?.lid) sealed = t
    ran = t
  }
  return {
    closest,
    packed: s.staff.packed ?? 0,
    errors: s.ledger.errors,
    paired,
    contact,
    served: s.served,
    resets,
    meters: +s.staff.walked.toFixed(2),
    ran: +ran.toFixed(2),
    sealed: sealed?.toFixed(2),
  }
}
