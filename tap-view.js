import * as T from 'three'
import { tapMark } from './tap-coach.js'
import { closeNow } from './brew.js'
import { recipe } from './drinks.js'

const outlet = 1.343,
  base = 0.953
export function contactHeight(c, surface) {
  return !c ? base : c.lid ? base + 0.301 : base + surface
}

// Samples are only visual. The tap owns the flow and the runoff ledger.
export function tapView(scene) {
  const jet = new T.Mesh(
    new T.CylinderGeometry(0.013, 0.009, 1, 16),
    new T.MeshStandardMaterial({ color: 0xd6831d }),
  )
  jet.position.z = 0.27
  const ripple = new T.Mesh(
    new T.RingGeometry(0.91, 1, 36),
    new T.MeshBasicMaterial({
      color: 0xffe4a6,
      transparent: true,
      depthWrite: false,
    }),
  )
  ripple.rotation.x = -Math.PI / 2
  const rings = [ripple, ripple.clone()]
  rings[1].material = ripple.material.clone()
  const cue = new T.Group()
  const tick = new T.Mesh(
    new T.BoxGeometry(0.04, 0.006, 0.006),
    new T.MeshBasicMaterial({ color: 0xffd34a }),
  )
  const ticks = [tick, tick.clone()]
  const band = new T.Mesh(new T.BoxGeometry(0.007, 0.024, 0.006), tick.material)
  const posts = []
  for (const [i, side] of [-1, 1].entries()) {
    const post = band.clone()
    posts.push(post)
    post.position.set(side * 0.116, 0, 0.089)
    ticks[i].position.set(side * 0.099, 0, 0.089)
    cue.add(post, ticks[i])
  }
  cue.position.set(0, base, 0.27)
  scene.add(jet, ...rings, cue)
  let surface = 0
  return {
    level(y) {
      surface = y
    },
    update(s, learning, eye) {
      const c = s.slots[1]
      const mark = learning && !s.auto && tapMark(c)
      cue.visible = !!mark
      if (cue.visible) {
        const r = recipe(c.label)
        // Match the near edge of the meniscus, even when leaning to one side.
        cue.rotation.y = eye ? Math.atan2(eye.x, eye.z - cue.position.z) : 0
        cue.position.y = base + mark * 0.0004
        for (const post of posts) post.scale.y = r.tolerance / 30
        const ready = s.open
          ? closeNow(s, c.tea, r.tea)
          : c.tea >= r.tea - r.tolerance
        const late = c.tea > r.tea + r.tolerance + 1e-6
        tick.material.color.setHex(
          late ? 0xff4223 : ready ? 0x3effa8 : 0xffd34a,
        )
      }
      jet.visible = !!s.open
      const y = contactHeight(c, surface)
      jet.position.y = (outlet + y) / 2
      jet.scale.y = outlet - y
      jet.scale.x = jet.scale.z = s.trickle ? 0.55 : 1
      for (const [i, ring] of rings.entries()) {
        ring.visible = !!(s.open && c && !c.lid && c.tea && !c.ice)
        if (!ring.visible) continue
        const t = (s.time * (s.trickle ? 1.8 : 2.7) + i * 0.5) % 1
        ring.position.set(0, y + 0.001, 0.27)
        ring.scale.setScalar(0.012 + t * 0.071)
        ring.material.opacity = (1 - t) * (s.trickle ? 0.43 : 0.8)
      }
    },
  }
}
