import { doubleMorning } from './sim/simulate-pearl-batch.mjs'
import { room } from '../src/coop.js'
import { act, tick } from '../src/shop.js'
import { carryStep, clearance } from '../src/aisle.js'
import { staffSpace, carriedCup, carryClearance } from '../src/staff-space.js'
export function bagWalk(second = true, period = 0, phase = 0) {
  const s = second ? room(doubleMorning()) : doubleMorning()
  for (const id of ['请店员', '店员冰袋', '接单开关', '接单开关']) act(s, id, 1)
  s.positions = [
    { x: 2.39, z: 1.12, yaw: 0 },
    { x: -2.64, z: 2.24, yaw: Math.PI },
  ].slice(0, second ? 2 : 1)
  let contact = 0,
    holds = 0,
    restarts = 0
  for (let i = 0; i < 30 * 22 && !s.bays.甲位; i++) {
    const t = i / 30,
      w = s.staff
    if (period)
      s.positions.forEach((p, j) => {
        const x =
          (j ? -2.64 : 2.39) +
          0.45 * Math.sin((t * 2 * Math.PI) / period + phase + j)
        s.positions[j] = carryStep(
          p,
          { ...p, x: p.x + Math.max(-0.075, Math.min(0.075, x - p.x)) },
          false,
          s.positions[1 - j],
          staffSpace(s),
        )
      })
    const before = w.progress
    tick(s, 1 / 30, s.positions, second)
    if (w.task === '借过一下！') holds++
    if (before && before < 2 && !w.progress) restarts++
    const obstacle = staffSpace(s).find((ob) => ob.armLane)
    for (const p of s.positions) {
      if (obstacle) {
        const a = obstacle.armLane,
          x = p.x - obstacle.x,
          z = p.z - obstacle.z
        const u = Math.max(0, Math.min(a.length, x * a.x + z * a.z))
        if (Math.hypot(x - u * a.x, z - u * a.z) < a.radius - 1e-7) contact++
      }
      if (Math.hypot(w.x - p.x, w.z - p.z) < clearance - 1e-7) contact++
      if (w.walking && w.carryYaw != null && w.hands[0]?.cups) {
        const c = carriedCup(w, 0)
        if (
          Math.hypot(c.x - p.x, c.z - p.z) <
          carryClearance(w.hands[0]) - 1e-7
        )
          contact++
      }
    }
  }
  return { s, contact, holds, restarts }
}
