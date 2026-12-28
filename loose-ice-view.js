import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { flightTime, iceFraction } from './loose-ice.js'
import { pads } from './prep.js'

// Three pieces per scoop. Keep the last four scoops per pad individually
// visible. Their shared melt pool includes all remaining portions.
export function looseIceView(scene) {
  const matrix = new T.Object3D()
  const batch = (geometry, color, opacity, count) => {
    const mesh = new T.InstancedMesh(geometry, new T.MeshStandardMaterial({
      color, transparent: true, opacity, roughness: .16, depthWrite: false,
    }), count * (pads.length + 1))
    mesh.frustumCulled = false
    mesh.count = 0
    scene.add(mesh)
    return mesh
  }
  const cubes = batch(new RoundedBoxGeometry(1, 1, 1, 2, .14), 0x9deaff, .9, 12)
  const water = batch(new T.SphereGeometry(1, 20, 8), 0x4abbd6, .66, 1)
  function place(mesh) {
    matrix.updateMatrix()
    mesh.setMatrixAt(mesh.count++, matrix.matrix)
  }
  return s => {
    cubes.count = water.count = 0
    for (const [key, stain] of Object.entries(s.clean.splashes ?? {})) {
      if (!stain.ice?.length) continue
      const bench = key === '暴锤'
      const [x, z] = bench ? [-1.1, .045] : pads[key]
      const base = bench ? 1.006 : .957
      const side = z > 2 ? -1 : 1
      let melted = 0
      for (const [i, portion] of stain.ice.entries()) {
        const age = Math.max(0, s.time - portion.at)
        const solid = iceFraction(portion, s.time)
        melted += (1 - solid) * Math.min(1, Math.max(0, (age - .4) * 6))
        if (!solid || i < stain.ice.length - 4) continue
        const width = .032 * Math.cbrt(solid)
        for (let j = 0; j < 3; j++) {
          const v = 1.12 + j * .32
          const landing = flightTime(j)
          const t = Math.min(age, landing)
          const bounce = Math.min(.14, age - t)
          const height = .27 + v * t - 4.905 * t * t + 4.905 * bounce * (.14 - bounce)
          const travel = .04 + .082 * t / landing + .02 * bounce / .14
          const angle = (j - 1) * .9 + (portion.at % .32) - .16
          matrix.position.set(x + Math.sin(angle) * travel, base + height + width / 2,
            z + side * Math.cos(angle) * travel)
          matrix.scale.setScalar(width)
          matrix.rotation.set((landing - t) * 9, angle + t * 4, bounce * Math.PI / .28)
          place(cubes)
        }
      }
      if (melted) {
        const radius = Math.min(.138, .094 * Math.sqrt(melted))
        matrix.position.set(x, base + .003, z + side * .112)
        matrix.rotation.set(0, 0, 0)
        matrix.scale.set(radius, .003, radius * .55)
        place(water)
      }
    }
    for (const mesh of [cubes, water]) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
    }
  }
}
