import { fallPose } from './ice-fall.js'
import { solidFraction } from './cup-ice.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Exact damped oscillator between changes in horizontal cup velocity.
export function spring() {
  let last = 0,
    x = 0,
    v = 0
  return (speed, dt) => {
    const u = T.MathUtils.clamp(speed, -3, 3)
    v -= 2.6 * (u - last)
    last = u
    const d = 4,
      w = 14,
      e = Math.exp(-d * dt),
      a = e * Math.cos(w * dt),
      b = (e * Math.sin(w * dt)) / w
    const next = x * a + (v + d * x) * b
    v = v * a - (d * v + (w * w + d * d) * x) * b
    return (x = next)
  }
}

function layer(mesh) {
  mesh.geometry = mesh.geometry.clone()
  const p = mesh.geometry.attributes.position,
    rest = p.array.slice()
  mesh.frustumCulled = false
  return (base, depth, x, z) => {
    if (!mesh.visible || !mesh.scale.y) return
    const k = mesh.scale.y
    for (let i = 0; i < p.count; i++) {
      const y = rest[3 * i + 1]
      // Linear displacement with height keeps adjacent layers in contact.
      const fraction = (mesh.position.y - base + y * k) / depth
      p.setY(i, y + (fraction * (x * p.getX(i) + z * p.getZ(i))) / k)
    }
    p.needsUpdate = true
    mesh.geometry.computeVertexNormals()
  }
}
const cube = new RoundedBoxGeometry(0.048, 0.048, 0.048, 2, 0.008)
const counterCube = new RoundedBoxGeometry(0.048, 0.048, 0.048, 1, 0.008)
const frost = new T.MeshStandardMaterial({ color: 0xbcecff, roughness: 0.24 })
export function liquidView(g, hand, tea, milk, foam, bubbles, ...extra) {
  const ice = new T.InstancedMesh(hand ? cube : counterCube, frost, 9)
  // Include all layers and motion, even when the first frame is nearly empty.
  ice.boundingSphere = new T.Sphere(new T.Vector3(0, 0.2, 0), 0.27)
  g.add(ice)
  const pose = new T.Object3D(),
    p = new T.Vector3(),
    prev = p.clone(),
    q = new T.Quaternion(),
    normal = p.clone()
  const layers = hand ? [tea, milk, foam, ...extra].map(layer) : []
  let active = false,
    sx,
    sz,
    x = 0,
    z = 0
  return (c, base, fill, dt, now = 0) => {
    if (!c) {
      active = false
      return
    }
    const depth = foam.visible ? bubbles.position.y - base : fill
    if (hand && depth > 0) {
      g.getWorldPosition(p)
      if (!active) {
        prev.copy(p)
        sx = spring()
        sz = spring()
        active = true
      }
      if (dt > 0) {
        normal
          .set(-sx((p.x - prev.x) / dt, dt), 1, -sz((p.z - prev.z) / dt, dt))
          .applyQuaternion(g.getWorldQuaternion(q).invert())
        prev.copy(p)
        const limit = Math.max(
          0,
          Math.min(0.78, (depth * 0.85) / 0.09, (0.269 - base - depth) / 0.09),
        )
        const scale = Math.min(
          1 / Math.max(0.45, normal.y),
          limit / Math.max(0.00001, Math.hypot(normal.x, normal.z)),
        )
        x = -normal.x * scale
        z = -normal.z * scale
      }
      for (const draw of layers) draw(base, depth, x, z)
      if (bubbles.visible) {
        bubbles.matrixAutoUpdate = false
        bubbles.updateMatrix()
        bubbles.matrix.elements[1] = x
        bubbles.matrix.elements[9] = z
      }
    } else {
      active = false
      x = z = 0
    }
    ice.visible = !!c.ice && !c.blended
    if (!ice.visible) return
    ice.count = 3 * Number(c.ice)
    for (let i = 0; i < ice.count; i++) {
      const a = (i * 2 * Math.PI) / 3 + 0.2 + Math.floor(i / 3) * 0.9
      const dx = 0.046 * Math.cos(a),
        dz = 0.046 * Math.sin(a)
      const level = fill * (1 + (x * dx + z * dz) / (depth || 1))
      pose.position.set(
        dx,
        Math.max(
          base + 0.028 + Math.floor(i / 3) * 0.05,
          Math.min(
            0.244,
            base +
              level -
              0.009 +
              0.026 * (1 - Number(c.ice)) +
              Math.floor(i / 3) * 0.05,
          ),
        ),
        dz,
      )
      pose.scale.setScalar(Math.cbrt(solidFraction(c, Math.floor(i / 3), now)))
      pose.rotation.set(0.12, a, 0.15)
      fallPose(c, i, now, pose)
      pose.updateMatrix()
      ice.setMatrixAt(i, pose.matrix)
    }
    ice.instanceMatrix.needsUpdate = true
  }
}
