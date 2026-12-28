import { meterFrame } from './meter-motion.js'
import * as T from 'three'
import { pads } from './prep.js'
import { meterPrice, heldMeter } from './milk-meter.js'

export function meterModel(parent, box, round, side) {
  const g = new T.Group()
  parent.add(g)
  const blue = 0x167395
  const jar = round(0, 0, 0, 0.087, 0.226, 0xa5d9ee, null, g)
  Object.assign(jar.material, {
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  })
  const milk = round(0, 0, 0, 0.078, 0.21, 0xfff3ce, null, g)
  for (const y of [-0.112, 0.112]) round(0, y, 0, 0.093, 0.024, blue, null, g)
  for (const y of [-0.035, 0.035, 0.105])
    box(0, y, 0.088, 0.069, 0.008, 0.006, blue, null, g)
  for (const y of [-0.074, 0.074])
    box(side * 0.111, y, 0, 0.09, 0.026, 0.032, blue, null, g)
  box(side * 0.146, 0, 0, 0.023, 0.16, 0.036, blue, null, g)
  const lever = round(0, 0.144, 0, 0.05, 0.043, 0xffb939, null, g)
  round(0, -0.133, 0, 0.021, 0.04, 0x234659, null, g)
  return (item, time, frame) => {
    g.visible = item?.tool === '定量奶壶'
    if (!g.visible) return
    const count = frame?.count ?? item.count
    lever.position.y = 0.144 - 0.026 * (frame?.plunger ?? 0)
    milk.visible = count > 0
    milk.scale.y = count / 3
    milk.position.y = -0.105 + 0.035 * count
    milk.material.color.set(item.until <= time ? 0xc89662 : 0xfff3ce)
  }
}

export function meterPose(parent, anchor, box, round, side, home) {
  const draw = meterModel(anchor, box, round, side)
  const stream = round(0, -0.333, 0, 0.012, 0.37, 0xfff3ce, null, anchor)
  const target = new T.Vector3(),
    upright = new T.Quaternion()
  function aimAt(id, weight) {
    if (!weight || !pads[id]) return
    const [x, z] = pads[id]
    anchor.position.addScaledVector(
      parent.worldToLocal(target.set(x, 1.48, z)).sub(home),
      weight,
    )
  }
  return (s, jug) => {
    const frame = meterFrame(s, jug)
    draw(jug, s.time, frame)
    stream.visible = !!frame?.flow
    anchor.position.copy(home)
    anchor.quaternion.identity()
    if (frame?.id == null) return
    aimAt(frame.previous, frame.from)
    aimAt(frame.id, frame.to)
    anchor.quaternion.slerp(
      parent.getWorldQuaternion(upright).invert(),
      frame.from + frame.to,
    )
  }
}
export function meterView(cam, box, round, plate, anchors) {
  const signs = [
    '定量奶壶 ¥' + meterPrice,
    '取还奶壶',
    '奶壶清洗中',
    '奶壶已取',
  ].map((title, i) =>
    plate(
      title,
      0.86,
      0.816,
      2.741,
      0.526,
      0.104,
      i === 0 ? '#a94827' : '#12556a',
      '#fff6de',
      '定量奶壶',
    ),
  )
  const sink = new T.Group()
  cam.parent.add(sink)
  sink.position.set(2.94, 1.336, 0)
  sink.rotation.z = Math.PI
  const wash = meterModel(sink, box, round, 1)
  const hands = [-1, 1].map((side, h) => {
    const anchor = new T.Group()
    anchors[h] = anchor
    cam.add(anchor)
    const pose = meterPose(
      cam,
      anchor,
      box,
      round,
      side,
      new T.Vector3(side * 0.236, -0.145, -0.54),
    )
    return (s) => pose(s, s.hands[h])
  })
  return (s) => {
    const washing = s.meter?.ready > s.time
    const mode = !s.meter ? 0 : washing ? 2 : heldMeter(s) ? 3 : 1
    signs.forEach((sign, i) => (sign.visible = i === mode))
    wash(washing ? { tool: '定量奶壶', count: 0 } : null, s.time)
    for (const draw of hands) draw(s)
  }
}
