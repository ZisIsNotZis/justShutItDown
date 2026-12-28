import { jugCapacity } from './jug.js'
import * as T from 'three'
import {
  puddleX,
  trayCapacity,
  mopCapacity,
  jugTrayCapacity,
} from './runoff.js'
import { allHands } from './hands.js'
import { volume } from './drinks.js'

const blue = 0x1376ae,
  cotton = 0xd4f4f6,
  amber = 0xb26a24
const up = new T.Vector3(0, 1, 0)
export function mopModel(parent, box, round) {
  const g = new T.Group()
  parent.add(g)
  const head = box(0, 0, 0, 0.34, 0.046, 0.135, cotton, null, g)
  const clamp = box(0, 0, 0, 0.27, 0.038, 0.1, blue, null, g)
  const pole = round(0, 0, 0, 0.016, 1, blue, null, g)
  const dir = new T.Vector3()
  return (item, grip, end, yaw = 0) => {
    g.visible = item?.tool === '拖把'
    if (!g.visible) return
    head.position.copy(end)
    clamp.position.copy(end)
    clamp.position.y += 0.04
    head.rotation.y = clamp.rotation.y = yaw
    head.material.color.set(
      item.ml >= mopCapacity ? 0x79513e : item.ml ? 0xc19565 : cotton,
    )
    dir.subVectors(grip, clamp.position)
    pole.scale.y = dir.length() + 0.15
    pole.quaternion.setFromUnitVectors(up, dir.normalize())
    pole.position.copy(clamp.position).addScaledVector(dir, pole.scale.y / 2)
  }
}
export function runoffView(cam, box, round, sign) {
  const tray = round(0, 0.925, 0.27, 0.29, 0.006, amber)
  const edge = box(-0.27, 0.925, 0.539, 0.078, 0.009, 0.12, amber)
  const lip = box(-0.27, 0.89, 0.563, 0.08, 0.078, 0.008, amber)
  const trail = round(-0.27, 0.004, 0.77, 0.23, 0.006, amber, '地面积茶')
  trail.scale.x = 0.36
  const drip = round(-0.27, 0.46, 0.59, 0.008, 0.92, amber)
  const bead = round(-0.27, 0.46, 0.59, 0.014, 0.04, 0xffb032)
  const puddle = round(-0.27, 0.006, 1.02, 0.26, 0.009, amber, '地面积茶')
  // A single uneven outline avoids dark seams from overlapping translucent discs.
  puddle.geometry = puddle.geometry.clone()
  const pos = puddle.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      a = Math.atan2(z, x)
    const k = 1 + 0.064 * Math.cos(5 * a) + 0.043 * Math.sin(9 * a)
    pos.setXYZ(i, x * k, pos.getY(i), z * k)
  }
  puddle.geometry.computeBoundingSphere()
  for (const m of [puddle, trail, tray]) {
    Object.assign(m.material, {
      transparent: true,
      opacity: 0.81,
      roughness: 0.17,
      depthWrite: false,
    })
  }
  const jugTrail = round(0.067, 0.004, 0.918, 0.134, 0.006, amber, '地面积茶')
  jugTrail.material.copy(trail.material)
  let centerX
  const rings = [0, 1].map(() => {
    const m = new T.Mesh(
      new T.RingGeometry(0.094, 0.1, 32),
      new T.MeshBasicMaterial({
        color: 0xffdb8b,
        transparent: true,
        depthWrite: false,
      }),
    )
    m.rotation.x = -Math.PI / 2
    m.position.set(-0.27, 0.014, 0.626)
    m.renderOrder = 1
    cam.parent.add(m)
    return m
  })
  const glints = [-0.52, -0.22, 0.47].map(() =>
    round(0, 0.013, 0, 0.014, 0.002, 0xffdf9a),
  )
  const id = '拖把'
  box(2.94, 0.205, 0.65, 0.45, 0.37, 0.22, blue, id)
  box(2.94, 0.39, 0.65, 0.47, 0.042, 0.24, 0x163e57, id)
  const parked = box(2.94, 0.44, 0.65, 0.34, 0.07, 0.15, cotton, id)
  sign('拖把 · 取还', 2.94, 0.23, 0.765, 0.42, 0.14, '#125989', '#ffffff', id)
  const grip = new T.Vector3(),
    end = new T.Vector3()
  const hands = [-1, 1].map((side) => {
    const show = mopModel(cam.parent, box, round)
    return (item, active, t) => {
      grip
        .set(side * 0.21, -0.19, -0.42)
        .applyQuaternion(cam.quaternion)
        .add(cam.position)
      end
        .set(side * 0.22, 0, -0.47)
        .applyAxisAngle(up, cam.rotation.y)
        .add(cam.position)
      end.y = 0.035
      if (active)
        end.set(
          centerX + 0.19 * Math.sin(t * 13),
          0.026,
          1.02 + 0.08 * Math.cos(t * 13),
        )
      show(item, grip, end, active ? 0 : cam.rotation.y)
    }
  })
  return (s, presses, target) => {
    tray.visible = s.spill > 0
    const r = Math.sqrt(Math.min(1, s.spill / trayCapacity))
    tray.scale.set(0.42 + r * 1.4, 1, 0.42 + r * 0.58)
    const cup = s.slots[1]
    drip.visible = bead.visible =
      s.open &&
      s.spill >= trayCapacity &&
      (!cup || cup.lid || volume(cup) >= 500)
    bead.position.y = 0.92 * (1 - ((s.time * 2.5) % 1) ** 2)
    const ml = s.clean.floorTea || 0
    const fromJug = s.clean.jugFloor || 0
    const share = ml ? Math.min(1, fromJug / ml) : 0
    centerX = puddleX(s.clean)
    puddle.position.x = centerX
    puddle.visible = ml > 0
    const f = Math.min(1, Math.sqrt(ml / 2200))
    const w = 0.17 + f * 0.6 + 0.337 * Math.min(share, 1 - share),
      d = 0.13 + f * 0.25
    puddle.scale.set(w / 0.26, 1, d / 0.26)
    edge.visible = lip.visible = drip.visible
    trail.visible = ml - fromJug > 1e-7
    jugTrail.visible = fromJug > 0
    jugTrail.scale.x = 0.42 + f * 0.52
    trail.scale.x = 0.19 + f * 0.28
    rings.forEach((m, i) => {
      const age = (s.time * 2.1 + i * 0.5) % 1
      const lower =
        s.jug?.running &&
        s.clean.jugSpill >= jugTrayCapacity &&
        s.jug.dock.tea >= jugCapacity
      m.visible = drip.visible || !!lower
      m.position.set(lower ? 0.067 : -0.27, 0.014, lower ? 0.817 : 0.626)
      m.scale.setScalar(age * 0.73)
      m.material.opacity = (1 - age) * 0.8
    })
    glints.forEach((m, i) => {
      m.visible = ml > 0
      m.position.set(
        centerX + w * [-0.52, -0.28, 0.47][i],
        0.013,
        1.02 + d * [-0.36, -0.46, 0.31][i],
      )
      m.scale.set((i === 1 ? 1 : 3) * (0.5 + f), 1, 0.27)
      m.rotation.y = i === 2 ? -0.23 : 0.23
    })
    parked.visible =
      s.prepper?.hands[0]?.tool !== id &&
      !allHands(s).some((c) => c?.tool === id)
    hands.forEach((show, h) =>
      show(
        s.hands[h],
        presses[h]?.tool === id && target === '地面积茶',
        s.time,
      ),
    )
  }
}
