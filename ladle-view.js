import { beads } from './pearl-motion.js'
import { stationAudio } from './station-audio.js'
import { pads } from './prep.js'
import { dipTime, reachTime, fallTime } from './drinks.js'
import * as T from 'three'
export function heldPearlTray(parent, box, round, side, peer = false, handles) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(side * 0.237, peer ? 1.095 : -0.26, peer ? -0.36 : -0.61)
  box(0, 0, 0, 0.29, 0.12, 0.23, 0x83ada9, null, g)
  box(0, 0.06, 0, 0.3, 0.015, 0.24, 0xffecd5, null, g)
  box(0, 0.069, 0, 0.273, 0.005, 0.215, 0x442021, null, g)
  for (const y of [-0.061, 0.061])
    box(side * 0.084, y, 0.144, 0.035, 0.021, 0.076, 0x31645d, null, g)
  const grip = round(side * 0.084, 0, 0.18, 0.018, 0.14, 0x31645d, null, g)
  handles?.push(grip)
  const beads = Array.from({ length: 18 }, (_, i) =>
    round(
      (Math.floor(i / 6) - 1) * 0.086 + ((i % 2) - 0.5) * 0.04,
      0.081,
      ((Math.floor(i / 2) % 3) - 1) * 0.054,
      0.019,
      0.032,
      0x23101a,
      null,
      g,
    ),
  )
  return (s, c) => {
    g.visible = c?.tool === '端珠盒'
    if (g.visible) {
      const drop = (peer ? s.partner : s)?.hands?.find(
        (x) => x?.drop?.dip,
      )?.drop
      const held = drop && !drop.air && drop.at - s.time > reachTime
      const shown = s.kitchen.tray.left + Number(!!held)
      beads.forEach((m, i) => (m.visible = i < shown * 6))
    }
  }
}
export function heldLadle(parent, box, round) {
  const group = new T.Group()
  parent.add(group)
  round(0, 0, 0, 0.076, 0.04, 0xffecd5, null, group)
  const handle = box(0, 0.05, 0.19, 0.032, 0.03, 0.29, 0xe5974e, null, group)
  handle.rotation.x = -0.28
  const pearls = Array.from({ length: 7 }, (_, i) =>
    round(
      i ? Math.cos((i * Math.PI) / 3) * 0.041 : 0,
      0.026,
      i ? Math.sin((i * Math.PI) / 3) * 0.041 : 0,
      0.019,
      0.029,
      0x391825,
      null,
      group,
    ),
  )
  return {
    group,
    show(c) {
      group.visible = c?.tool === '珍珠勺' && !c.drop
      if (group.visible) for (const m of pearls) m.visible = !!c.count
    },
  }
}

// One shop spoon. Both viewpoints follow the same pad and shop clock.
export function dropView(scene, cam, box, round) {
  const model = heldLadle(scene, box, round)
  const group = model.group
  const balls = new T.InstancedMesh(
    new T.SphereGeometry(0.012, 12, 8),
    new T.MeshStandardMaterial({ color: 0x391825 }),
    10,
  )
  scene.add(balls)
  balls.frustumCulled = false
  const end = new T.Vector3(),
    pos = new T.Vector3(),
    matrix = new T.Matrix4()
  const home = new T.Vector3(),
    rest = new T.Quaternion(),
    base = new T.Vector3(),
    across = new T.Vector3(),
    yaw = new T.Quaternion()
  let lastLanding, bus
  return (s, audio, heldCups, peerCups) => {
    const local = s.hands.findIndex((c) => c?.drop)
    const h = local < 0 ? s.partner?.hands.findIndex((c) => c?.drop) : local
    const item = (local < 0 ? s.partner : s)?.hands[h]
    const d = item?.drop
    const event = s.pearlCue
    if (
      audio &&
      event &&
      lastLanding !== undefined &&
      event.seq !== lastLanding &&
      event.day === s.day &&
      s.time - event.at < 0.4
    ) {
      bus ??= stationAudio(audio)
      if (pads[event.pad]) [base.x, base.z] = pads[event.pad]
      bus.locate(cam, base.x, base.z)
      pearlSound(audio, bus.input, event.missed)
    }
    lastLanding = event?.seq ?? 0
    balls.visible = !!d?.air
    const dipping = !!d?.dip && !d.air && d.at - s.time > reachTime
    model.show(d ? { tool: '珍珠勺', count: dipping ? 0 : item.count } : null)
    if (!d) return
    const side = h ? 1 : -1
    const target =
      d.hand == null ? null : (local >= 0 ? heldCups : peerCups)[d.hand]
    if (d.hand != null && (!target || !target.parent.visible)) {
      balls.visible = group.visible = false
      return
    }
    if (target) {
      target.getWorldPosition(base)
      base.y += 0.46
      target.parent.getWorldQuaternion(yaw)
      across.set(1, 0, 0).applyQuaternion(yaw)
      across.y = 0
      across.normalize()
      yaw.setFromAxisAngle(group.up, Math.atan2(-across.z, across.x))
    } else {
      const [x, z] = pads[d.pad]
      base.set(x, 1.465, z)
      across.set(1, 0, 0)
    }
    const { x, y, z } = base
    const localPad = local >= 0 && !target
    const reach = d.air
      ? 1
      : clampUnit(
          1 -
            (d.at - s.time) / (reachTime + (!localPad && d.dip ? dipTime : 0)),
        )
    const u = reach * reach * (3 - 2 * reach)
    const fall = d.air ? clampUnit(1 - (d.at - s.time) / fallTime) : 0
    if (localPad) {
      cam.localToWorld(home.set(side * 0.22, -0.178, -0.58))
      pos.copy(home)
      if (d.dip) {
        const dip = clampUnit(1 - (d.at - s.time - reachTime) / dipTime)
        const approach = dip * dip * (3 - 2 * dip)
        const pocket = (s.kitchen.tray.left - 1) * 0.086
        cam.localToWorld(pos.set(-side * 0.237 + pocket, -0.16, -0.61))
        pos.lerp(home, 1 - approach)
        pos.y += 0.097 * Math.sin(Math.PI * approach)
      }
    } else if (local >= 0)
      cam.localToWorld(pos.set(side * (d.dip ? -0.237 : 0.22), -0.178, -0.58))
    else if (target)
      pos.copy(base).addScaledVector(across, side * 0.33).y -= 0.32
    else pos.set(x + side * 0.25, 1.16, z + 0.58)
    // Approach the valve pad from the near edge to clear the tap handle.
    const offset = d.pad === 1 ? 0.108 : 0
    group.position
      .set(x, y, z + offset)
      .addScaledVector(across, side * 0.079)
      .lerp(pos, 1 - u)
    group.position.y += 0.09 * Math.sin(Math.PI * u)
    group.rotation.set(
      0.46 * (1 - u),
      side * u * 0.72,
      side * (0.94 * u + fall * 0.65),
    )
    if (target) group.quaternion.premultiply(yaw)
    if (localPad) {
      const t = clampUnit((fall - 0.22) / 0.78),
        back = t * t * (3 - 2 * t)
      group.position.lerp(home, back)
      group.position.y += 0.105 * Math.sin(back * Math.PI)
      rest.setFromAxisAngle(across, 0.46).premultiply(cam.quaternion)
      group.quaternion.slerp(rest, 1 - u * (1 - back))
    }
    if (!d.air) return local >= 0 ? group : null
    for (let i = 0; i < 10; i++) {
      const b = beads[i]
      const u = clampUnit(
        (fallTime * fall - i * 0.004) / (fallTime - i * 0.004),
      )
      const drop = (target ? 0.46 : 0.512) - 0.035 - b.y
      pos.set(
        b.x,
        -0.035 - drop * (0.24 * u + 0.76 * u * u),
        b.z + offset * (1 - u),
      )
      if (target) pos.applyQuaternion(yaw)
      pos.add(base)
      // Follow the actual receiving rim, including the pitch of a held cup.
      if (target) {
        end.set(b.x, b.y, b.z).applyMatrix4(target.matrixWorld)
        pos.x += (end.x - pos.x) * u
        pos.z += (end.z - pos.z) * u
        pos.y += (end.y - (base.y - 0.46 + b.y)) * u * u
      } else if (z > 2) {
        pos.x -= 2 * b.x * u
        pos.z -= 2 * b.z * u
      }
      balls.setMatrixAt(i, matrix.makeTranslation(pos.x, pos.y, pos.z))
    }
    balls.instanceMatrix.needsUpdate = true
    return local >= 0 ? group : null
  }
}
function clampUnit(t) {
  return Math.min(1, Math.max(0, t))
}

export function pearlSound(audio, output, missed = false) {
  for (let j = 0; j < 3; j++) {
    const tone = audio.createOscillator(),
      gain = audio.createGain(),
      at = audio.currentTime + j * 0.025
    tone.frequency.setValueAtTime(missed ? 198 - j * 32 : 410 + j * 87, at)
    tone.frequency.exponentialRampToValueAtTime(missed ? 55 : 108, at + 0.054)
    gain.gain.setValueAtTime(0.042, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.063)
    tone.connect(gain).connect(output)
    tone.start(at)
    tone.stop(at + 0.07)
  }
}
