import * as T from 'three'
import { fruitWaste, binLimit, fill, rindWarning, flyDelay } from './waste.js'
export function wasteBag(cam, round) {
  const ink = 0x27383a
  const g = new T.Group()
  cam.add(g)
  round(0, 0, 0, 0.165, 0.246, ink, null, g)
  round(0, 0.143, 0, 0.118, 0.06, ink, null, g)
  round(0, 0.185, 0, 0.043, 0.076, 0x152628, null, g)
  round(0, 0.182, 0, 0.05, 0.018, 0xf18a31, null, g)
  return g
}
export function wasteView(cam, box, round, sign) {
  const front = '扎袋',
    rear = '厨余桶',
    ink = 0x27383a
  box(-3.7, 0.226, 0.58, 1.0, 0.2, 0.07, ink, front)
  sign(
    '厨余 · 扎袋',
    -3.94,
    0.23,
    0.622,
    0.48,
    0.14,
    '#a83b27',
    '#fffae3',
    front,
  )
  const marks = Array.from({ length: binLimit }, (_, i) =>
    box(-3.65 + i * 0.037, 0.23, 0.624, 0.027, 0.098, 0.018, 0x162421, front),
  )
  box(3.54, 0.51, 3.23, 0.81, 1.02, 0.62, 0x356b49, rear)
  box(3.54, 1.04, 3.21, 0.85, 0.083, 0.69, ink, rear)
  box(3.54, 1.105, 3.01, 0.32, 0.063, 0.079, 0xa4c568, rear)
  sign(
    '厨余投放',
    3.54,
    0.79,
    2.907,
    0.67,
    0.208,
    '#f6cf56',
    '#183a33',
    rear,
  ).rotation.y = Math.PI
  const bags = [-1, 1].map((side) => {
    const g = wasteBag(cam, round)
    g.position.set(side * 0.249, -0.28, -0.61)
    return g
  })
  const peelCloud = wasteCloud(marks[0].parent, -3.34, 0.67)
  const binCloud = wasteCloud(marks[0].parent, -3.55, 0.32)
  return (s) => {
    peelCloud(s.time, s.prep.rindAt, s.prep.rinds)
    binCloud(s.time, s.bin.rindAt, fruitWaste(s.bin))
    const count = fill(s.bin)
    marks.forEach((m, i) =>
      m.material.emissive.setHex(
        i < count ? (count >= 10 ? 0xf0461e : 0xdfa732) : 0,
      ),
    )
    bags.forEach((g, h) => {
      const c = s.hands[h]
      g.visible = c?.tool === '厨余袋'
      if (g.visible) {
        g.scale.setScalar(0.69 + (0.31 * c.count) / binLimit)
        g.rotation.z = 0.05 * Math.sin(4 * s.time)
      }
    })
  }
}

// Visual feedback only. Nothing in the cloud is a raycast target.
function wasteCloud(scene, x, y) {
  const root = new T.Group()
  root.position.set(x, y, 0.72)
  scene.add(root)
  const scratch = new T.Object3D()
  function batch(geometry, color, count) {
    const mesh = new T.InstancedMesh(
      geometry,
      new T.MeshBasicMaterial({ color }),
      count,
    )
    mesh.frustumCulled = false
    root.add(mesh)
    return mesh
  }
  const bodies = batch(new T.IcosahedronGeometry(0.014, 0), 0x24181b, 8)
  const wings = batch(new T.BoxGeometry(0.022, 0.005, 0.013), 0xfff4cd, 16)
  const waves = batch(new T.SphereGeometry(0.011, 5, 4), 0xd0dc57, 30)
  waves.material.transparent = true
  waves.material.opacity = 0.65
  waves.material.depthWrite = false
  function place(mesh, i, x, y, z, angle = 0, scale = 1) {
    scratch.position.set(x, y, z)
    scratch.rotation.z = angle
    scratch.scale.setScalar(scale)
    scratch.updateMatrix()
    mesh.setMatrixAt(i, scratch.matrix)
  }
  return (time, at, n) => {
    const age = time - at
    root.visible = !!n && age >= rindWarning
    if (!root.visible) return
    for (let i = 0; i < 30; i++) {
      const k = Math.floor(i / 10),
        u = (i % 10) / 10
      place(
        waves,
        i,
        (k - 1) * 0.102 + 0.018 * Math.sin(8 * u - 5 * time + k),
        0.015 + 0.16 * u,
        0.012,
        0,
        1 - u * 0.78,
      )
    }
    waves.instanceMatrix.needsUpdate = true
    bodies.count = age >= flyDelay ? Math.min(8, 3 + n) : 0
    wings.count = bodies.count * 2
    for (let i = 0; i < bodies.count; i++) {
      const a = time * (2.4 + i * 0.19) + i * 4
      const px = 0.23 * Math.cos(a) + 0.025 * Math.sin(5 * a)
      const py = 0.12 + 0.09 * Math.sin(1.8 * a) + 0.022 * Math.cos(a * 4)
      const pz = 0.072 + 0.064 * Math.sin(a)
      const beat = 0.72 + 0.67 * Math.sin(time * 32 + i)
      place(bodies, i, px, py, pz)
      for (let j = 0; j < 2; j++) {
        const d = j * 2 - 1
        place(wings, 2 * i + j, px + d * 0.014, py + 0.012, pz, d * beat)
      }
    }
    bodies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true
  }
}
