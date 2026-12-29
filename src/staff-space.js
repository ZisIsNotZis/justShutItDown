import { pocketActions } from './bag-pocket.js'
import { activeTips } from './counter-dose.js'
import { workerFootprint, pouringLane } from './aisle.js'
import { finishPoint, unavailable, stationPoint } from './layout.js'

export const reachClearance = 0.32
export const carryClearance = (c) =>
  c?.cups ? 0.54 : c?.tool === '冰桶' ? 0.39 : reachClearance
// Contact points on the actual rim, not the position of the worker.
// The same edge drives the arm sweep, the render pose and player collision.
export function supplyReach(s, id, side = 0) {
  if (id === '倒掉' && s.staff?.scrapTrip)
    return { x: -3.97, y: 0.55, z: 0.58, edge: 0.14, back: false }
  if (id === '压盖开关')
    return { x: 1.86, y: 0.49, z: 0.616, edge: 0.12, back: false }
  if (id === '左盖仓' || id === '右盖仓')
    return {
      x: id === '左盖仓' ? 1.72 : 2.04,
      y: 1.552,
      z: 0.558,
      edge: 0.1,
      back: false,
    }
  if (id === '打包袋')
    return { x: 2.39 + side * 0.16, y: 0.81, z: 0.63, edge: 0.16, back: false }
  if (id === '制冰机' || id === '四份冰' || id === '保冷冰')
    return { x: -2.64 + side * 0.27, y: 1.18, z: 2.8, edge: 0.27, back: true }
  if (
    (id === '加冰' || (id === '加瓜' && s.staff?.hands[0]?.forFruit)) &&
    !unavailable(s, id)
  ) {
    const [x, z] = stationPoint(s, id),
      back = z > 2
    return {
      x: x + side * 0.17,
      y: 1.18,
      z: z + (back ? -0.43 : 0.43),
      edge: 0.17,
      back,
      stance: back ? 2.24 + z - 3.21 : 1.12 + z,
    }
  }
}
const cargo = (c) =>
  (c && !c.tool) ||
  c?.cups ||
  c?.tool === '干珠盒' ||
  c?.tool === '冰桶' ||
  c?.tool === '卷膜'
export const bagGrip = (h) => ({ x: h ? 0.265 : -0.265, z: -0.35 })

// During a reach the cup moves between the worker and the counter. Reserve
// this segment until the next staff decision, including between network poses.
// Staff navigation samples the same segment that collision sweeps as a capsule.
export function doseLane(actor, p, now) {
  return activeTips(actor, now).flatMap((tip) => pouringLane(p, tip).slice(1))
}
export function doseSpace(actor, p, now) {
  if (!p) return []
  return activeTips(actor, now).map(([x, z]) => {
    const length = Math.hypot(p.x - x, p.z - z)
    return {
      x,
      z,
      armLane: {
        x: (p.x - x) / (length || 1),
        z: (p.z - z) / (length || 1),
        length,
        radius: reachClearance,
      },
    }
  })
}
export function staffSpace(s, peer, partner) {
  const obstacles = [s.staff, s.prepper]
    .filter(Boolean)
    .flatMap(workerFootprint)
  const w = s.staff
  obstacles.push(
    ...doseSpace(w, w, s.time),
    ...doseSpace(partner, peer, s.time),
  )
  if (w?.walking && w.carryYaw != null)
    for (let h = 0; h < 2; h++)
      if (cargo(w.hands[h]))
        obstacles.push({
          ...carriedCup(w, h),
          cupClearance: carryClearance(w.hands[h]),
        })
  const pocket =
    pocketActions.get(w?.target) ?? supplyReach(s, w?.target, w?.finishSide)
  if (
    (((w?.progress || w?.pocketLift != null) && !w.walking) || w?.atSupply) &&
    (pocket ||
      ((w.target === '封杯' || w.target === '出餐') &&
        cargo(w.hands[w.hand]))) &&
    !unavailable(s, w.target)
  ) {
    const p = pocket ?? finishPoint(s, w.target)
    const x = w.x - p.x,
      z = w.z - p.z
    const length = Math.hypot(x, z)
    if (length)
      obstacles.push({
        x: p.x,
        z: p.z,
        armLane: {
          x: x / length,
          z: z / length,
          length,
          radius: carryClearance(w.hands[w.hand]),
        },
      })
  }
  return obstacles
}

// Local coordinates match the model's grip. The tucked pair stays 26 cm
// apart (cup diameter 19.6 cm), with the rims clear of the apron.
export function gripOffset(h, tucked) {
  return {
    x: (h ? 1 : -1) * (tucked ? 0.13 : 0.236),
    z: tucked ? -0.268 : -0.336,
  }
}
function itemGrip(c, h, tucked) {
  if (c?.cups) return bagGrip(h)
  if (c?.tool === '冰桶') return { x: h ? 0.236 : -0.236, z: -0.36 }
  return gripOffset(h, tucked)
}
export function carriedCup(w, h, yaw = w.carryYaw, tucked = w.tucked) {
  const { x, z } = itemGrip(w.hands?.[h], h, tucked)
  const c = Math.cos(yaw),
    sn = Math.sin(yaw)
  return { x: w.x + c * x + sn * z, z: w.z - sn * x + c * z }
}

export function carryPose(w, people, previous) {
  const hands = [0, 1].filter((h) => cargo(w.hands[h]))
  if (!hands.length) return {}
  const radius = Math.max(
    ...hands.map((h) => {
      const c = w.hands[h],
        g = itemGrip(c, h, false)
      return Math.hypot(g.x, g.z) + carryClearance(c)
    }),
  )
  const near = (Array.isArray(people) ? people : people ? [people] : []).filter(
    (p) => Math.hypot(w.x - p.x, w.z - p.z) < radius,
  )
  const angle =
    previous == null
      ? w.heading
      : previous +
        0.8 *
          Math.atan2(
            Math.sin(w.heading - previous),
            Math.cos(w.heading - previous),
          )
  const fits = (yaw, tucked) =>
    hands.every((h) => {
      const cup = carriedCup(w, h, yaw, tucked)
      return near.every(
        (p) =>
          Math.hypot(p.x - cup.x, p.z - cup.z) >= carryClearance(w.hands[h]),
      )
    })
  if (!near.length || fits(angle, false)) return { carryYaw: angle }
  for (let i = 0; i < 24; i++) {
    const yaw = angle + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI) / 12
    if (fits(yaw, true)) return { carryYaw: yaw, tucked: true }
  }
  return null
}
