import { snapLid } from './lid-motion.js'
import * as T from 'three'
import { rollSize } from './film.js'
export const foil = 0x5de3d5
// A common cardboard core. Only the wound stock changes radius.
export function filmRoll(parent, round, x, y, z, sideways = false, id = null) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  if (sideways) g.rotation.z = Math.PI / 2
  round(0, 0, 0, 0.033, 0.216, 0x966437, id, g)
  const stock = round(0, 0, 0, 0.087, 0.202, foil, id, g)
  const seam = new T.Mesh(
    new T.BoxGeometry(0.012, 0.18, 0.002),
    new T.MeshStandardMaterial({ color: 0xfff0b4 }),
  )
  g.add(seam)
  const bands = [-0.082, 0.082].map((y) =>
    round(0, y, 0, 0.088, 0.014, 0x133743, id, g),
  )
  return {
    g,
    show(n, phase = 0) {
      g.visible = n != null
      if (!g.visible) return
      const factor = Math.sqrt(0.14 + (0.86 * n) / rollSize)
      stock.visible = n > 0
      seam.visible = n > 0
      seam.position.set(
        Math.sin(phase) * 0.087 * factor,
        0,
        Math.cos(phase) * 0.087 * factor,
      )
      seam.rotation.y = phase
      for (const band of bands) {
        band.visible = n > 0
        band.scale.x = band.scale.z = factor
      }
      stock.scale.x = stock.scale.z = factor
    },
  }
}
let disc
export function coverShape(lid, c, normal, peeling = false) {
  if (c.film || (peeling && c.peeledFilm)) {
    disc ??= new T.CylinderGeometry(0.106, 0.106, 0.004, 40)
    lid.geometry = disc
    lid.material.color.setHex(foil)
  } else if (disc && lid.geometry === disc) {
    snapLid(lid)
    lid.material.color.setHex(normal)
  }
}
