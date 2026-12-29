import { sticker, lidNumber } from './paper.js'
import * as T from 'three'
import { pockets } from './bag-pocket.js'
import { packedColor } from './takeaway.js'

// The two sides of the chute can accept one cup each. The mouth of the
// opening masks the travelling model as it slides back under the counter.
export function wasteDrops(scene, round, handles, peer = false, cups) {
  const lanes = [-1, 1].map((side) => {
    const group = new T.Group()
    group.visible = false
    scene.add(group)
    const body = round(0, 0, 0, 0.098, 0.28, 0xffffff, null, group)
    const capTop = round(0, 0.145, 0, 0.108, 0.022, 0xb6382d, null, group)
    const showLabel = sticker(group, 0, 0.067, 0.102, 0.144)
    const cap = new T.Group()
    cap.position.y = -0.156
    group.add(cap)
    const showNumber = lidNumber(cap)
    const start = new T.Vector3()
    const finish = new T.Vector3(-3.97 + side * 0.107, 0.5, 0.34)
    let age = 0,
      loose = false
    return {
      startDrop({ slot, kind, h, label, lid = true }) {
        showLabel(label)
        showNumber(lid ? label : null)
        capTop.visible = lid
        loose = slot == null
        if (loose) {
          const model = cups?.[h]
          if (!model) return
          model.localToWorld(start.set(0, peer ? 0 : 0.14, 0))
        } else {
          const p = pockets[slot]
          handles[h].localToWorld(start.set(p.x, 0.156, p.z))
        }
        body.material.color.setHex(packedColor[kind])
        group.visible = true
        age = 0
      },
      update(dt, audio) {
        if (!group.visible) return
        const prev = age
        age += dt
        const t = Math.min(1, age / 0.3)
        const lift = Math.sin(Math.PI * t)
        group.position.lerpVectors(start, finish, t * t)
        group.position.y += (loose ? 0.06 : peer ? 0.56 : 0.37) * lift
        if (peer) {
          group.position.z = T.MathUtils.lerp(start.z, finish.z, t)
        } else group.position.z += 0.05 * lift
        group.rotation.x = 0.31 - (Math.PI * 0.5 + 0.31) * t * t
        group.rotation.z = -side * 0.22 * lift
        if (prev < 0.24 && age >= 0.24 && audio) {
          const hit = audio.createOscillator(),
            amp = audio.createGain(),
            at = audio.currentTime
          hit.type = 'triangle'
          hit.frequency.setValueAtTime(side < 0 ? 182 : 213, at)
          hit.frequency.exponentialRampToValueAtTime(62, at + 0.08)
          amp.gain.setValueAtTime(0.19, at)
          amp.gain.exponentialRampToValueAtTime(0.001, at + 0.13)
          hit.connect(amp).connect(audio.destination)
          hit.start(at)
          hit.stop(at + 0.14)
        }
        if (t === 1) group.visible = false
      },
    }
  })
  return {
    start(event) {
      for (const cup of event.cups ?? [event]) lanes[cup.h].startDrop(cup)
    },
    update: (dt, audio) => lanes.forEach((l) => l.update(dt, audio)),
  }
}
