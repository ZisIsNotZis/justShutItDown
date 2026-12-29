import { pouringMilk } from './decant.js'
import { jugDepth } from './jug.js'
import * as T from 'three'
import { pads } from './prep.js'
// Integrate the horizontal free surface across parallel strips of the
// tilted cylinder. Keep the lowest edge of the rim over the receiving cup.
const n = 32,
  radius = 0.088,
  height = 0.278
const strips = Array.from({ length: n + 1 }, (_, i) => {
  const x = radius * ((2 * i) / n - 1)
  return [x, Math.sqrt(Math.max(0, radius ** 2 - x ** 2))]
})
const area = strips.reduce((sum, [, z]) => sum + z, 0)
function surface(slope, x) {
  return Math.max(0, height - slope * (radius + x))
}
export function tiltSlope(ml) {
  return slopeForDepth(0.0004 * ml)
}
export function slopeForDepth(depth) {
  const target = area * depth
  let lo = 0,
    hi = 60
  for (let j = 0; j < 16; j++) {
    const slope = (hi + lo) / 2
    let sum = 0
    for (const [x, z] of strips) sum += z * surface(slope, x)
    if (sum > target) lo = slope
    else hi = slope
  }
  return (lo + hi) / 2
}
export function fillSurface(geom, side, slope, reach = 1, level = 0) {
  const pos = geom.attributes.position
  strips.forEach(([u, w], j) => {
    const y = reach * surface(slope, u) + (1 - reach) * level,
      k = j * 4
    pos.setXYZ(k, side * u, 0, -w)
    pos.setXYZ(k + 1, side * u, y, -w)
    pos.setXYZ(k + 2, side * u, y, w)
    pos.setXYZ(k + 3, side * u, 0, w)
  })
  pos.needsUpdate = true
}
export function fluid() {
  const mesh = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(12 * (n + 1)), 3)
  mesh.setAttribute('position', pos)
  const idx = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 4; j++) {
      const a = i * 4 + j,
        b = i * 4 + ((j + 1) % 4)
      idx.push(a, b, b + 4, a, b + 4, a + 4)
    }
  mesh.setIndex(idx)
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.14, 0), 0.22)
  return mesh
}
// Pivot the pair around the stream so looking down does not bend gravity.
const pitch = new T.Quaternion(),
  across = new T.Vector3(1, 0, 0)
function level(cam, model) {
  pitch.setFromAxisAngle(across, -cam.rotation.x)
  model.position.z += 0.72
  model.position.applyQuaternion(pitch)
  model.position.z -= 0.72
  model.quaternion.premultiply(pitch)
}
export function receiveTea(cam, model, h) {
  model.position.set((h ? 1 : -1) * 0.095, -0.35, -0.72)
  model.quaternion.identity()
  level(cam, model)
}
export function tiltView(cam, g, hand, liquid, round) {
  const side = hand ? 1 : -1
  const geom = fluid()
  const tipped = new T.Mesh(
    geom,
    new T.MeshBasicMaterial({ color: 0xe2a437, side: T.DoubleSide }),
  )
  g.add(tipped)
  const stream = round(0, 0, 0, 0.009, 0.13, 0xe6aa46)
  stream.visible = false
  const root = stream.parent
  const offset = new T.Vector3(),
    axis = new T.Vector3(0, 0, 1)
  return (cup, i, fine) => {
    const milk = pouringMilk(cup)
    const pouring =
      i != null && (milk || !!cup?.tea) && (!cup.tool || cup.tool === '分茶壶')
    stream.visible = tipped.visible = pouring
    if (!pouring) {
      g.position.set(side * 0.23, -0.31, -0.58)
      g.quaternion.identity()
      return
    }
    tipped.material.color.setHex(milk ? 0xfff7df : 0xe2a437)
    stream.material?.color.setHex(milk ? 0xfff7df : 0xe6aa46)
    liquid.visible = false
    const direct = i === '手中'
    const frame =
      direct && !cam.isCamera && cup.tool === '分茶壶' ? cam.parent : cam
    const [x, z] = direct
        ? [-side * 0.095, cam.isCamera ? -0.72 : -0.44]
        : pads[i],
      slope =
        cup.tool === '分茶壶'
          ? slopeForDepth(jugDepth(cup.tea))
          : tiltSlope(milk ? cup.milk : cup.tea)
    fillSurface(geom, side, slope)
    const lip = x + side * 0.025
    stream.scale.x = stream.scale.z = fine ? 0.5 : 1
    const parent = direct ? frame : root
    if (stream.parent !== parent) parent.add(stream)
    const y = direct ? (cam.isCamera ? 0.05 : 1.42) : 1.352
    stream.position.set(lip, y - 0.065, z)
    stream.quaternion.identity()
    if (direct && cam.isCamera) level(cam, stream)
    g.quaternion.setFromAxisAngle(
      axis,
      side * Math.atan((slope * g.scale.y) / g.scale.x),
    )
    offset
      .set(-side * radius, height, 0)
      .multiply(g.scale)
      .applyQuaternion(g.quaternion)
    g.position.set(lip, y, z).sub(offset)
    if (direct) {
      if (cam.isCamera) level(cam, g)
      if (frame !== cam) cam.worldToLocal(frame.localToWorld(g.position))
      return
    }
    cam.worldToLocal(g.position)
    g.quaternion.premultiply(cam.quaternion.clone().invert())
  }
}
