import { cartonSound } from './carton-audio.js'
import { heaterX } from './counter-controls.js'
import { rear } from './drinks.js'
import { packed } from './unpack.js'

export function cartonView(box, sign, camera, reduced) {
  function carton(id, x, z, w, d, h, side) {
    const y = 0.918,
      face = z + (side * d) / 2,
      paper = 0xd69854
    const shell = [box(x, y + h / 2, z, w, h, d, paper, id)]
    const sealed = [],
      opened = []
    function label(group, text, height, width, bg, ink, offset = 0) {
      const m = sign(
        text,
        x,
        y + height,
        face + side * (0.012 + offset),
        w * 0.91,
        width,
        bg,
        ink,
        id,
      )
      if (side < 0) m.rotation.y = Math.PI
      group.push(m)
    }
    label(shell, '↑ ' + id + ' ↑', h * 0.28, 0.098, '#623a20', '#ffe6aa')
    label(sealed, '撕开封条', h * 0.74, 0.103, '#ba3925', '#fff6d9')
    label(opened, '双手抬箱', h * 0.74, 0.103, '#195448', '#fff6d9')
    const tape = box(x, y + h / 2, face, w * 0.16, h, 0.01, 0xf7ce81, id)
    const seam = box(x, y + h + 0.005, z, w * 0.16, 0.01, d, 0xf7ce81, id)
    sealed.push(
      seam,
      box(
        x,
        y + h * 0.05,
        face + side * 0.006,
        w * 0.16,
        h * 0.1,
        0.004,
        0xd43d22,
        id,
      ),
    )
    // Decorative tail never intercepts the next click on the equipment.
    const strips = Array.from({ length: 10 }, (_, i) =>
      box(x, y, face, w * 0.16, h / 10, 0.004, i === 9 ? 0xd43d22 : 0xffdf83),
    )
    const flaps = []
    for (const dir of [-1, 1]) {
      shell.push(
        box(x + dir * w * 0.43, y + h / 2, face, 0.013, h, 0.008, 0x995528, id),
      )
      const flap = box(
        x + dir * w * 0.36,
        y + h + 0.072,
        z,
        w * 0.47,
        0.018,
        d,
        0xe7b374,
        id,
      )
      flaps.push({ dir, flap })
      opened.push(flap)
    }
    const recycle = id + '纸板'
    const lip = side === 1 ? 0.55 : 2.83
    const flat = Array.from({ length: 3 }, (_, i) =>
      box(
        x,
        side === 1 ? 0.31 : 0.19,
        lip + side * i * 0.008,
        w * 0.85,
        side === 1 ? 0.43 : 0.27,
        0.008,
        i === 1 ? 0x78452b : paper,
        recycle,
      ),
    )
    const sticker = sign(
      '纸板 · 回收',
      x,
      side === 1 ? 0.35 : 0.2,
      lip + side * 0.023,
      w * 0.78,
      0.086,
      '#255541',
      '#fff3d5',
      recycle,
    )
    if (side < 0) sticker.rotation.y = Math.PI
    flat.push(sticker)
    let previous = -1,
      elapsed = Infinity
    return (s, dt, audio) => {
      const stage = packed(s, id)
      if (previous !== stage) {
        const changed =
          (previous === 2 && stage === 1) ||
          ((previous === 1 || previous === 2) && stage === 0)
        elapsed = changed && !reduced.matches ? 0 : Infinity
        if (changed && audio) cartonSound(audio, camera, x, z, stage === 1)
        previous = stage
        for (const m of shell) m.visible = !!stage
        for (const m of opened) m.visible = stage === 1
        for (const m of sealed) m.visible = stage === 2
        for (const m of flat) m.visible = stage === 0
        for (const m of strips) m.visible = false
        tape.visible = stage === 2
        if (stage === 2) {
          tape.scale.y = 1
          tape.position.y = y + h / 2
        }
      } else if (elapsed === Infinity) return
      elapsed += dt
      if (stage === 1) {
        const pull = Math.min(1, elapsed / 0.24)
        tape.visible = pull < 1
        tape.scale.y = 1 - pull
        tape.position.y = y + (h * (1 + pull)) / 2
        let px = x,
          py = y + pull * h,
          pz = face + side * 0.004
        for (const [i, m] of strips.entries()) {
          m.visible = pull < 1
          const angle =
            side *
            (2.8 - 2.24 * Math.min(1, i / 7) + 0.15 * Math.sin(i + pull * 10))
          const length = (h * pull * (1 - pull ** 4)) / strips.length
          const yaw = 0.88
          const dx = Math.sin(yaw) * Math.sin(angle) * length,
            dy = Math.cos(angle) * length,
            dz = Math.cos(yaw) * Math.sin(angle) * length
          m.position.set(px + dx / 2, py + dy / 2, pz + dz / 2)
          m.rotation.set(angle, yaw, 0, 'YXZ')
          px += dx
          m.scale.y = (length * strips.length) / h
          py += dy
          pz += dz
        }
        for (const { dir, flap } of flaps) {
          const t = Math.max(0, elapsed - (dir === 1 ? 0.18 : 0.14))
          const angle =
            t >= 0.34 ? 0.93 : 0.93 * (1 - Math.exp(-14 * t) * Math.cos(20 * t))
          flap.rotation.z = -dir * angle
          flap.position.x = x + dir * w * (0.49 - 0.235 * Math.cos(angle))
          flap.position.y = y + h + 0.01 + w * 0.235 * Math.sin(angle)
        }
      }
      if (stage === 0) {
        const bend = Math.max(0, 1 - elapsed / 0.12) ** 2
        for (const [i, m] of flat.entries()) {
          const layer = Math.min(i, 2)
          m.position.z =
            lip +
            side * (i === 3 ? 0.023 : i * 0.008) +
            side * layer * bend * 0.065
        }
      }
      if (elapsed >= 0.52) elapsed = Infinity
    }
  }
  const front = carton('烧水机', heaterX, -0.305, 0.403, 0.44, 0.992, 1)
  const rearPot = carton('珍珠锅', rear.珍珠锅, 3.18, 0.638, 0.66, 0.639, -1)
  return (s, dt, audio) => {
    front(s, dt, audio)
    rearPot(s, dt, audio)
  }
}
