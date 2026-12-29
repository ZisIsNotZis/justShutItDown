import { pads, refillPad } from '../../src/prep.js'
import { outOfReach, interactionRange } from '../../src/layout.js'
import { beyondFixed } from '../../src/fixed-reach.js'
import { pocketActions } from '../../src/bag-pocket.js'
import { carrying } from '../../src/supply.js'
import { tick } from '../../src/shop.js'

// Horizontal movement sensitivity only. Stand on the centre line and stop
// at the nearest reachable point, using the same distance checks as play.
export function aisleWalk() {
  const pose = { x: 0, z: 1.54 }
  let metres = 0
  function reachable(s, id, x) {
    const p = { x, z: pose.z }
    const pad = refillPad(id) ?? id
    if (typeof pad === 'number') {
      const [a, b] = pads[pad]
      return Math.hypot(a - x, b - p.z) <= interactionRange
    }
    const pocket = pocketActions.get(id)
    if (pocket)
      return Math.hypot(pocket.x - x, pocket.z - p.z) <= interactionRange
    return !outOfReach(s, p, id) && !beyondFixed(p, id, interactionRange)
  }
  function approach(s, id) {
    if (id == null || reachable(s, id, pose.x)) return false
    for (let i = 1; i <= 170; i++) {
      for (const sign of [-1, 1]) {
        const dx = i * sign * 0.05
        if (Math.abs(pose.x + dx) > 4.25 || !reachable(s, id, pose.x + dx))
          continue
        const dt = Math.abs(dx) / (carrying(s) ? 1.43 : 2.25)
        const steps = Math.ceil(dt / 0.08)
        const x = pose.x
        for (let j = 1; j <= steps; j++) {
          pose.x = x + (dx * j) / steps
          tick(s, dt / steps, pose)
        }
        metres += Math.abs(dx)
        return true
      }
    }
    throw Error('中心线够不到 ' + id)
  }
  return { pose, approach, metres: () => +metres.toFixed(2) }
}
