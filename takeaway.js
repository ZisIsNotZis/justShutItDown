import { bays } from './bag-pocket.js'

export const packedColor = { fruit: 0xe65a41, milk: 0xe6bf88, tea: 0xa97532 }
export function bagBand(parent, box, offset = 0) {
  const parts = []
  for (const side of [-1, 1]) {
    parts.push(
      box(
        0,
        offset + 0.231,
        side * 0.248,
        0.087,
        0.202,
        0.009,
        0xc63420,
        null,
        parent,
      ),
    )
    for (let i = 0; i < 3; i++)
      parts.push(
        box(
          0,
          offset + 0.174 + i * 0.052,
          side * 0.254,
          0.051,
          0.011,
          0.003,
          0xffdf8b,
          null,
          parent,
        ),
      )
  }
  parts.push(
    box(0, offset + 0.33, 0, 0.087, 0.009, 0.505, 0xc63420, null, parent),
  )
  return (sealed) => {
    for (const p of parts) p.visible = !!sealed
  }
}
export function strawSleeve(parent, box, offset = 0) {
  const sticks = [-1, 1].map((side) => {
    const stick = box(
      side * 0.029,
      offset + 0.225,
      0.235,
      0.026,
      0.31,
      0.012,
      0xff9228,
      null,
      parent,
    )
    stick.rotation.z = -side * 0.08
    return stick
  })
  return (n, age = 1) =>
    sticks.forEach((stick, i) => {
      stick.visible = i < (n || 0)
      const t = i === n - 1 ? Math.min(1, Math.max(0, age / 0.22)) : 1
      stick.position.y = offset + 0.225 + 0.11 * (1 - t) ** 2
      stick.position.z = 0.235 + 0.09 * (1 - t) ** 2
    })
}
export function bagFrame(parent, box, offset = 0) {
  const liner = box(
    0,
    offset + 0.112,
    0.247,
    0.444,
    0.067,
    0.006,
    0x29cafe,
    null,
    parent,
  )
  const green = 0x0d6653
  box(0, offset + 0.081, 0, 0.479, 0.162, 0.475, 0xf6d191, null, parent)
  box(0, offset + 0.112, 0.24, 0.48, 0.046, 0.005, green, null, parent)
  for (const d of [-1, 1])
    box(d * 0.227, offset + 0.304, 0, 0.017, 0.306, 0.02, green, null, parent)
  box(0, offset + 0.453, 0, 0.465, 0.023, 0.024, green, null, parent)
  return (until, now) => {
    liner.visible = until != null
    if (liner.visible)
      liner.material.color.setHex(until > now ? 0x29cafe : 0x81989d)
  }
}

export const transferTime = 0.6
export function walkDelay(receipt) {
  return bays[receipt?.bay] || (receipt?.bag && receipt.atWindow) ? transferTime + 0.12 : 0.32
}
function ease(t) {
  t = Math.max(0, Math.min(t, 1))
  return t * t * (3 - 2 * t)
}
// Move the handle in world space, then let the hand carry it. The bag
// clears the sill before lowering, even when the receiver is short.
export function passBag(grip, bag, bay, age, origin) {
  bag.position.set(0, 0, 0)
  grip.updateWorldMatrix(true, false)
  bag.scale.setScalar(1 / grip.matrixWorld.getMaxScaleOnAxis())
  if ((!bays[bay] && !origin) || age >= transferTime) return
  const t = age / transferTime
  const slide = ease((t - 0.12) / 0.88)
  const point = bag.position
  grip.localToWorld(point)
  const lift = Math.max(1.68, point.y)
  if (origin) {
    // Cross the sill with the bag bottom clear before lowering the handle.
    const height = Math.max(lift, origin.y)
    point.set(
      origin.x + (point.x - origin.x) * slide,
      origin.y + (height - origin.y) * ease(t / 0.25) +
        (point.y - height) * ease((t - 0.78) / 0.22),
      origin.z + (point.z - origin.z) * slide,
    )
    grip.worldToLocal(point)
    return
  }
  point.set(
    bays[bay] + (point.x - bays[bay]) * ease((t - 0.42) / 0.58),
    1.413 +
      (lift - 1.413) * ease(t / 0.4) +
      (point.y - lift) * ease((t - 0.8) / 0.2),
    0.075 + (point.z - 0.075) * slide,
  )
  grip.worldToLocal(point)
}
