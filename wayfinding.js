import { carryStep, clearance } from './aisle.js'
import { keepInShop } from './stance.js'
import * as T from 'three'
import { interactionRange } from './layout.js'

// Project the actual sign, including its parent station transform. Keep the
// aim point at the centre, even on a slanted sign or a narrow display.
const corner = new T.Vector3()
function signFrame(m, cam, centre, w, h) {
  if (m.geometry.type !== 'PlaneGeometry') return [32, 32]
  const { width, height } = m.geometry.parameters
  let dx = 0,
    dy = 0
  for (const x of [-0.5, 0.5])
    for (const y of [-0.5, 0.5]) {
      corner
        .set(width * x, height * y, 0)
        .applyMatrix4(m.matrixWorld)
        .project(cam)
      dx = Math.max(dx, Math.abs(corner.x - centre.x) * w)
      dy = Math.max(dy, Math.abs(corner.y - centre.y) * h)
    }
  return [
    Math.round(T.MathUtils.clamp(dx + 12, 32, w * 0.48)),
    Math.round(T.MathUtils.clamp(dy + 12, 28, h * 0.38)),
  ]
}
const pos = new T.Vector3()
export function waypoint(m, cam, w, h, patch) {
  const edge = patch && (patch.x || patch.y)
  if (edge) m.localToWorld(pos.copy(patch))
  else m.getWorldPosition(pos)
  const behind =
    (pos.z - cam.position.z) * Math.cos(cam.rotation.y) +
      (pos.x - cam.position.x) * Math.sin(cam.rotation.y) >
    0
  cam.worldToLocal(pos)
  const left = pos.x < 0
  if (behind) return { turn: left ? 'left' : 'right' }
  const far = pos.length() > interactionRange
  pos.z = Math.min(-0.001, pos.z)
  pos.applyMatrix4(cam.projectionMatrix)
  const arrow =
    Math.abs(pos.x) > 0.92
      ? left
        ? '◀'
        : '▶'
      : Math.abs(pos.y) > 0.88
        ? pos.y > 0
          ? '▲'
          : '▼'
        : ''
  const x = 50 + 50 * T.MathUtils.clamp(pos.x, -0.92, 0.92)
  const y = 50 - 50 * T.MathUtils.clamp(pos.y, -0.88, 0.88)
  const [width, height] = arrow ? [36, 36] : edge ? [28, 28] : signFrame(m, cam, pos, w, h)
  return { x, y, arrow, width, height, far }
}

// Ray-test the housing as well as the printed sign. A neighbouring control
// may cover the sign at an oblique angle while leaving the housing visible.
const checkRay = new T.Raycaster()
checkRay.layers.enable(1)
const offsets = [
  [0, 0],
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [-1, 1], [1, -1], [-1, -1],
]
// The centre of a wide panel may be outside arm's reach even when
// a clear patch is close enough. Always confirm with the real click ray.
function aimFace(m, cam, probe, hit, patch) {
  if (!m?.visible || !m.parent?.visible) return false
  m.updateWorldMatrix(true, false)
  const plane = m.geometry.type === 'PlaneGeometry'
  const { width, height } = m.geometry.parameters ?? {}
  for (const [x, y] of offsets) {
    if (!plane && (x || y)) break
    pos.set(x ? 0.36 * width * x : 0, y ? 0.34 * height * y : 0, 0)
      .applyMatrix4(m.matrixWorld).sub(cam.position)
    const d = pos.lengthSq()
    if (!d || d > interactionRange ** 2) continue
    const yaw = cam.rotation.y
    if (pos.z * Math.cos(yaw) + pos.x * Math.sin(yaw) > 0) continue
    const pitch = Math.atan2(pos.y, Math.hypot(pos.x, pos.z))
    if (pitch < -1.45 || pitch > 1.4) continue
    probe.set(cam.position, pos.normalize())
    if (hit(probe) === m.userData.id) {
      patch?.set(x ? 0.36 * width * x : 0, y ? 0.34 * height * y : 0, 0)
      return true
    }
  }
  return false
}
export function reachableFace(faces, cam, hit, patch) {
  return faces.find(face => aimFace(face, cam, checkRay, hit, patch))
}

// One tap snapshots the current sign. Never follow a changed ticket or press a control.
export function glance(cam, m, probe, hit) {
  if (!aimFace(m, cam, probe, hit)) return
  const pitch = Math.atan2(pos.y, Math.hypot(pos.x, pos.z))
  const angle = Math.atan2(-pos.x, -pos.z) - cam.rotation.y
  const turn = Math.atan2(Math.sin(angle), Math.cos(angle))
  if (Math.abs(turn) > Math.PI / 2 || pitch < -1.45 || pitch > 1.4) return

  return turnView(cam, turn, pitch)
}

// A distant sign supplies a bearing, never permission to interact. Snapshot
// the world position once. Leave the aisle visible on the way to low shelves.
export function orient(cam, face) {
  if (!face?.visible || !face.parent?.visible) return
  face.getWorldPosition(pos).sub(cam.position)
  const horizontal = Math.hypot(pos.x, pos.z)
  if (horizontal < 0.001) return
  const delta = Math.atan2(-pos.x, -pos.z) - cam.rotation.y
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
  const pitch = T.MathUtils.clamp(Math.atan2(pos.y, horizontal), -0.55, 0.4)
  return turnView(cam, turn, pitch)
}

export function faceCounter(cam) {
  const yaw = cam.rotation.y
  return turnView(cam, Math.atan2(-Math.sin(yaw), Math.cos(yaw)), cam.rotation.x)
}

function turnView(cam, turn, pitch) {
  const yaw = cam.rotation.y,
    start = cam.rotation.x
  const span = Math.hypot(turn, pitch - start)
  const duration = 0.08 + 0.1 * span
  let time = 0
  return (dt) => {
    time += dt
    const f = T.MathUtils.smoothstep(time, 0, duration)
    cam.rotation.set(start + (pitch - start) * f, yaw + turn * f, 0, 'YXZ')
    return time >= duration
  }
}

// Predict a short step using the same yaw and counter limits as walking.
// Keep the last direction while it still offers similar progress, so a
// diagonal approach doesn't alternate between two keys every few frames.
const steps = [
  ['A', -1, 0],
  ['D', 1, 0],
  ['W', 0, -1],
  ['S', 0, 1],
]
export function approachKey(cam, target, previous, obstacles) {
  const { x, z } = cam.position
  const c = Math.cos(cam.rotation.y),
    s = Math.sin(cam.rotation.y)
  // Clear the fridge corners before walking along the rear counter.
  const across = Math.abs(target.x - x) > 1.1
  // Prefer the open side over a gap with less than 7 cm to spare.
  // This is a route preference only. Actual collision radii stay unchanged.
  const penalty = (x, z) => {
    if (!obstacles?.length) return 0
    let value = 0
    for (const o of obstacles) {
      if (o.armLane || o.cupClearance) continue
      const nearFront = o.z < 0.85 + clearance + 0.07,
        nearRear = o.z > 2.59 - clearance - 0.07
      if (!nearFront && !nearRear) continue
      const depth = nearFront ? o.z + clearance - z : z - o.z + clearance
      value +=
        Math.max(0, Math.min(0.9, depth)) *
        Math.max(0, 1.1 - Math.abs(x - o.x)) *
        2
    }
    return value
  }
  const cost = (x, z) =>
    penalty(x, z) +
    Math.hypot(target.x - x, target.z - z) +
    (across ? 2 * Math.max(0, z - 2.55) : 0)
  const start = cost(x, z)
  let key = '',
    best = 0
  for (const [name, right, back] of steps) {
    const p = { x, z }
    for (let i = 0; i < 6; i++) {
      p.x += 0.045 * (right * c + back * s)
      p.z += 0.045 * (back * c - right * s)
      keepInShop(p)
    }
    const progress = start - cost(p.x, p.z)
    if (progress <= 0.005) continue
    const score = progress + (previous === name ? 0.055 : 0)
    if (score > best) {
      key = name
      best = score
    }
  }
  if (!obstacles?.length) return key
  const yaw = cam.rotation.y
  const origin = { x, z, yaw }
  const stride = (p, right, back) => {
    let q = p
    for (let i = 0; i < 6; i++) {
      const next = keepInShop({
        x: q.x + 0.045 * (right * c + back * s),
        z: q.z + 0.045 * (back * c - right * s),
        yaw,
      })
      q = carryStep(q, next, false, null, obstacles)
    }
    return q
  }
  // Most steps need no detour. Check two strides ahead before committing.
  const direct = steps.find(([name]) => name === key)
  const reverse = { A: 'D', D: 'A', W: 'S', S: 'W' }[previous]
  if (direct && key !== reverse) {
    const [, r, b] = direct
    const q = stride(origin, r, b)
    const p = stride(q, r, b)
    if (cost(q.x, q.z) < start - 0.06 && cost(p.x, p.z) < start - 0.16)
      return key
  }
  // A detour may initially increase the distance to the sign. Search only
  // the local aisle, then re-evaluate against moving people next frame.
  const open = [{ p: origin, depth: 0, score: 0 }]
  const visited = new Set()
  const cell = (p) => Math.round(p.x * 7) * 100 + Math.round(p.z * 7)
  visited.add(cell(origin))
  for (let n = 0; n < 60 && open.length; n++) {
    let best = 0
    for (let j = 1; j < open.length; j++)
      if (open[j].score < open[best].score) best = j
    const [node] = open.splice(best, 1)
    if (node.depth && cost(node.p.x, node.p.z) < start - 0.52) return node.first
    for (const [name, r, b] of steps) {
      const p = stride(node.p, r, b)
      const id = cell(p)
      if (visited.has(id)) continue
      visited.add(id)
      const first = node.first || name
      const depth = node.depth + 1
      open.push({
        p,
        first,
        depth,
        score:
          cost(p.x, p.z) +
          depth * 0.18 -
          (first === previous ? 0.14 : 0) +
          (first === reverse ? 0.55 : 0),
      })
    }
  }
  return null
}
