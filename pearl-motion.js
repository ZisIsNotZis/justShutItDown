import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { handPeriod } from './drinks.js'

// The ladle and the cup share ten visual samples of one 45 ml portion.
// At the catch tick the samples change owners, not positions.
export const beads = Array.from({ length: 10 }, (_, i) => {
  const a = i * 2.4,
    r = 0.014 + 0.026 * Math.sqrt(i / 9)
  return { x: r * Math.cos(a), z: r * Math.sin(a), y: 0.224 + i * 0.005 }
})
const sphere = new T.SphereGeometry(0.012, 12, 8)
// Keep a single instanced draw and the same ten sample centres per scoop.
// A broken sample has two ragged pieces with a gap between the cut edges.
const broken = mergeGeometries([
  new T.IcosahedronGeometry(0.01).scale(0.82, 1.22, 1).translate(-0.009, 0, 0),
  new T.IcosahedronGeometry(0.009).rotateZ(0.6).translate(0.01, 0.001, 0.002),
])
const syrup = new T.MeshStandardMaterial({ color: 0x351925, roughness: 0.26 })
const fragmentScale = new T.Vector3(1, 0.46, 1)
const matrix = new T.Matrix4()
export function pearlBed(group) {
  const pearls = new T.InstancedMesh(sphere, syrup, 110)
  pearls.boundingSphere = new T.Sphere(new T.Vector3(0, 0.14, 0), 0.17)
  group.add(pearls)
  let rest = -1
  function show(s, c, motor = 0) {
    const portions = c.pearls || 0
    pearls.count = portions * 10
    pearls.visible = !!portions
    if (!portions) {
      rest = -1
      return
    }
    pearls.geometry = c.burstPearls ? broken : sphere
    const age =
      c.pearlCatch?.day === s.day ? s.time - c.pearlCatch.at : Infinity
    const stroke =
      motor ||
      Math.min(1, Math.max(0, (s.time - (c.shakenAt ?? -1)) / handPeriod))
    const shaking = stroke > 0 && stroke < 1
    const falling = age >= 0 && age < 0.22
    const shape = c.burstPearls ? portions + 12 : portions
    if (!falling && !shaking && rest === shape) return
    rest = falling || shaking ? -1 : shape
    for (let j = 0; j < pearls.count; j++) {
      const layer = Math.floor(j / 10),
        i = j % 10
      const a = (i * Math.PI) / 5 + layer * 0.31
      const y0 = 0.013 + layer * 0.018
      const r = (i % 4 === 1 ? 0.043 : 0.079) + 0.002 * Math.cos(j * 3.07)
      let x = r * Math.sin(a),
        y = y0,
        z = r * Math.cos(a)
      if (falling && layer === portions - 1) {
        const b = beads[i]
        const v = 1.76 + 0.05 * i
        const hit = (Math.sqrt(v * v + 19.62 * (b.y - y0)) - v) / 9.81
        const t = Math.min(age, hit)
        const after = age - hit
        const travel = Math.min(1, age / (hit + 0.07))
        const roll = travel * (2 - travel)
        x = b.x + (x - b.x) * roll
        z = b.z + (z - b.z) * roll
        y =
          b.y -
          v * t -
          4.905 * t * t +
          Math.max(0, after * (0.41 - 4.905 * after))
      } else if (shaking) {
        const surge = Math.sin(Math.PI * stroke) ** 2
        const drift = a + surge * (0.25 + 0.18 * Math.sin(j))
        x = r * Math.sin(drift)
        z = r * Math.cos(drift)
        y +=
          surge * Math.min(0.26 - y0, 0.035 + 0.032 * Math.cos(a + stroke * 4))
      }
      if (c.burstPearls)
        matrix
          .makeRotationY(a + 0.22 * Math.sin(j))
          .scale(fragmentScale)
          .setPosition(x, y - 0.006, z)
      else matrix.makeTranslation(x, y, z)
      pearls.setMatrixAt(j, matrix)
    }
    pearls.instanceMatrix.needsUpdate = true
  }
  return { pearls, show }
}
