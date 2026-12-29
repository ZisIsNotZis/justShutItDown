import { approachPoint } from './sim/simulate-operator.mjs'
import { carryStep, clearance, footprint, loadKind, waypoint } from '../src/aisle.js'
import { keepInShop } from '../src/stance.js'
import { outOfReach, interactionRange } from '../src/layout.js'
import { beyondFixed } from '../src/fixed-reach.js'
import { pads } from '../src/prep.js'
import assert from 'node:assert/strict'

export function crewWalk(reach = 0.5) {
  const byStation = [{}, {}]
  const metres = [0, 0]
  const turns = [0, 0]
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  function approach(s, seat, id, dt) {
    const p = s.positions[seat],
      peer = s.positions[1 - seat]
    const load = loadKind(seat ? s.partner : s),
      other = loadKind(seat ? s : s.partner)
    const obstacles = footprint(peer, other)
    const [x, z] = approachPoint(s, id, load ? 1.5 : seat ? 1.76 : 1.21, true)
    assert.ok(Number.isFinite(x), String(id))
    const back = z >= 2
    const yaw = back ? Math.PI : 0
    const within = (q) =>
      !outOfReach(s, q, id) &&
      !beyondFixed(q, id, interactionRange) &&
      (typeof id !== 'number' ||
        Math.hypot(q.x - pads[id][0], q.z - pads[id][1]) <= interactionRange)
    const near = Math.abs(p.x - x) <= reach + 0.001 && Math.abs(p.z - z) < 0.02
    if (near && Math.abs(p.yaw - yaw) < 0.01 && within(p)) return true
    const clamp = (dx) => Math.min(reach, Math.max(-reach, dx))
    let goal = { x: x + clamp(p.x - x), z }
    if (!within(goal)) goal.x = x
    if (obstacles.some((o) => distance(goal, o) < clearance)) {
      const alternate = [x - reach, x + reach, x]
        .map((x) => keepInShop({ x, z }))
        .find(
          (q) =>
            within(q) && obstacles.every((o) => distance(q, o) >= clearance),
        )
      if (alternate) goal = alternate
    }
    let turn = yaw
    if (load && p.yaw > 0.01 && !back) {
      goal = { x: -3.38, z: 1.7 }
      if (p.yaw === Math.PI && distance(p, goal) > 0.01) turn = Math.PI
    }
    const dest = waypoint(p, goal, obstacles) ?? goal
    const k = Math.min(
      1,
      (dt * (load ? 1.43 : 2.25)) / Math.max(1e-8, distance(p, dest)),
    )
    const step = keepInShop({
      x: p.x + (dest.x - p.x) * k,
      z: p.z + (dest.z - p.z) * k,
      yaw:
        p.yaw +
        Math.sign(turn - p.yaw) * Math.min(Math.abs(turn - p.yaw), dt * 5),
    })
    const to = carryStep(p, step, load, peer, [], other)
    assert.ok(distance(to, peer) >= clearance - 1e-6)
    metres[seat] += distance(p, to)
    byStation[seat][id] = (byStation[seat][id] ?? 0) + distance(p, to)
    turns[seat] += Math.abs(p.yaw - to.yaw)
    Object.assign(p, to)
    return false
  }
  return { metres, turns, byStation, approach }
}
