import { LatheGeometry, Vector2 } from 'three'

// Roll the lip and recess the centre in one shared mesh. Keep the flat
// ticket inside the lip and leave the underside closed for peeling.
let geometry
export function snapLid(mesh) {
  geometry ??= new LatheGeometry(
    [
      [0, -0.003],
      [0.092, -0.003],
      [0.097, -0.005],
      [0.099, -0.011],
      [0.105, -0.011],
      [0.107, -0.009],
      [0.107, 0.005],
      [0.104, 0.01],
      [0.099, 0.011],
      [0.095, 0.01],
      [0.092, 0.005],
      [0.089, 0.004],
      [0.084, 0.004],
      [0.082, 0.007],
      [0.078, 0.008],
      [0, 0.008],
    ].map(([r, y]) => new Vector2(r, y)),
    32,
  )
  mesh.geometry = geometry
  return mesh
}

// The last few centimetres of a hand press. The low edge seats first,
// then the skirt flexes and settles. The physical action remains instant.
export function pressPose(lid, c, now, y = 0.29) {
  const age = now - c.pressedLidAt
  const side = c.lidSide
  let x = 0,
    z = 0,
    angle = 0
  if (c.lid && side && age >= 0 && age < 0.18) {
    if (age < 0.105) {
      const u = 1 - age / 0.105
      angle = side * 0.31 * u
      x = side * 0.061 * u * u
      z = 0.029 * u * u
      y += 0.107 * Math.abs(Math.sin(angle)) + 0.085 * u * u
    } else {
      const t = (age - 0.105) / 0.075
      y -= 0.005 * (1 - t) * Math.sin(2 * Math.PI * t)
    }
  }
  lid.position.set(x, y, z)
  lid.rotation.z = angle
}
