import { melonHits } from './lemon.js'
import { reach } from './handoff.js'
import * as T from 'three'
import { chunkCount, counterChunk } from './cut-motion.js'
import {
  scoopTime,
  pieceDelay,
  spoonRotation,
  spoonOffset,
  pieceOffset,
} from './scoop-motion.js'
import { melonChunks } from './pulp-view.js'

// A cup can change seats and keep the same hand index mid-stroke.
// Only the person who took the portion should reach for the ladle.
export function scoopAge(s, hands, h, seat, dirty) {
  const c = hands[h]
  const d = c?.dropFruit
  if (
    !d?.bin ||
    d.passed ||
    (d.use != null && d.use !== s.clean.scoopUse) ||
    s.clean.scoop === 'held' ||
    s.clean.scoopWash ||
    d.day !== s.day ||
    (d.seat ?? 0) !== seat ||
    melonHits(c) ||
    c.lid ||
    c.dose ||
    c.atBlender ||
    hands[1 - h] ||
    dirty[1 - h] ||
    d.side !== (h ? -1 : 1)
  )
    return Infinity
  return s.time - d.at
}

export function scoopModel(parent, box, round) {
  const model = new T.Group()
  parent.add(model)
  const steel = 0xb2cfd1
  round(0, 0, 0, 0.088, 0.012, steel, null, model)
  const rim = new T.Mesh(
    new T.CylinderGeometry(0.094, 0.086, 0.045, 20, 1, true),
    new T.MeshStandardMaterial({ color: steel, side: T.DoubleSide }),
  )
  rim.position.y = 0.023
  model.add(rim)
  const handle = box(0, 0.051, 0.184, 0.032, 0.032, 0.23, 0x235951, null, model)
  handle.rotation.x = -0.28
  const neck = box(0, 0.027, 0.101, 0.028, 0.024, 0.068, steel, null, model)
  neck.rotation.x = -0.28
  const residue = new T.Group()
  model.add(residue)
  for (const [x, z] of [
    [-0.035, 0.021],
    [0.018, -0.027],
    [0.04, 0.012],
  ])
    round(x, 0.009, z, 0.021, 0.009, 0xe94738, null, residue)
  return { model, residue, handle }
}
export function fruitScoop(parent, box, round) {
  const { model, residue } = scoopModel(parent, box, round)
  const pieces = melonChunks(model)
  const to = new T.Vector3()
  const grip = { model, hand: 0 }
  return (s, cups, hands, seat = 0, dirty = s.clean.hands) => {
    model.visible = false
    const held = hands.findIndex((c) => c?.tool === '瓜勺')
    residue.visible = held >= 0
    if (held >= 0) {
      const side = held ? 1 : -1
      model.visible = true
      model.position.set(
        side * 0.22,
        parent.isCamera ? -0.15 : 1.1,
        parent.isCamera ? -0.65 : -0.55,
      )
      const pass = reach(s, held, !!parent.isCamera)
      model.position.x -= side * 0.07 * pass
      model.position.y += 0.08 * pass
      model.position.z -= 0.11 * pass
      model.rotation.set(0.44 - 0.72 * pass, side * 0.25, 0, 'YXZ')
      for (const piece of pieces) piece.visible = false
      grip.hand = held
      return grip
    }
    for (const h of [0, 1]) {
      const age = scoopAge(s, hands, h, seat, dirty)
      if (age < 0 || age >= 0.44 || !cups[h].visible) continue
      const d = hands[h].dropFruit
      const [x, z] = d.bin
      const [dx, y, dz] = counterChunk(chunkCount(d.portions) - 1)
      const sign = z > 2 ? -1 : 1
      model.position.set(x + sign * dx, y - 0.036, z + sign * dz)
      parent.worldToLocal(model.position)
      const reach =
        T.MathUtils.smoothstep(age, 0, 0.2) *
        (1 - T.MathUtils.smoothstep(age, 0.29, 0.44))
      spoonOffset(to, d.side).add(cups[h].position)
      model.position.lerp(to, reach)
      model.position.y += 0.39 * reach * (1 - reach)
      spoonRotation(model.quaternion, d.side, age)
      pieces.forEach((piece, j) => {
        piece.visible = age - scoopTime < j * pieceDelay
        pieceOffset(piece.position, j)
      })
      model.visible = true
      grip.hand = 1 - h
      return grip
    }
  }
}
