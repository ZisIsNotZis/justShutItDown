import * as T from 'three'

// One folded pad. Keep the top tessellated so the damp edge can move
// across the fabric without swapping textures or adding decals.
const dry = new T.Color(0xffc342)
const damp = new T.Color(0xb54f2a)
const seam = new T.Color(0xffedb1)
const hem = new T.Color(0x813c22)
const tint = new T.Color()
export function towelModel(parent) {
  const g = new T.BoxGeometry(0.19, 0.036, 0.18, 20, 6, 18)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const edge = Math.max(Math.abs(x) / 0.095, Math.abs(z) / 0.09)
    const crease = 1 - 0.035 * Math.cos((y * Math.PI) / 0.009) * edge ** 6
    const curl = 0.003 * Math.sin(x * 58 + z * 26) * edge ** 3
    p.setXYZ(i, x * crease, y * (1 - 0.18 * edge ** 12) + curl, z * crease)
  }
  g.computeVertexNormals()
  g.setAttribute(
    'color',
    new T.BufferAttribute(new Float32Array(p.count * 3), 3),
  )
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true }))
  parent.add(mesh)
  colorTowel(mesh, 0)
  return mesh
}

export function colorTowel(mesh, wet) {
  if (mesh.userData.wet === wet) return
  mesh.userData.wet = wet
  const { position, color } = mesh.geometry.attributes
  const fill = Math.min(wet / 12, 1)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i)
    const front = z + 0.009 * Math.sin(x * 86) + 0.006 * Math.cos(x * 57)
    const soak = T.MathUtils.smoothstep(
      0.24 * fill - 0.12 - front,
      -0.012,
      0.012,
    )
    const stripe = Math.abs(x) > 0.079 && Math.abs(x) < 0.09
    tint.copy(stripe ? seam : dry).lerp(stripe ? hem : damp, soak)
    if (wet >= 12) tint.multiplyScalar(0.54)
    color.setXYZ(i, tint.r, tint.g, tint.b)
  }
  color.needsUpdate = true
  mesh.material.roughness = 0.95 - 0.64 * fill
}
