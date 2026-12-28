import { looseIceView } from './loose-ice-view.js'
import { colorTowel, towelModel } from './towel-view.js'
import { tipStage } from './sugar-tip.js'
import { mainSocket, scoopStage, rodStage, socketStage } from './wash-station.js'
import { dockPrice } from './rod-wash.js'
import { scoopModel } from './fruit-scoop.js'
import { runoffView } from './runoff-view.js'
import { pads } from './prep.js'
import * as T from 'three'
import { surface } from './hygiene.js'
export function wipePoint(id) {
  const key = surface(id)
  return typeof id === 'number' && pads[id]
    ? [pads[id][0], 0.985, pads[id][1]]
    : key === 'sensorSmear'
      ? [0.212, 1.292, 0.207]
      : key === 'board'
        ? [-3, 1.045, 0.02]
        : key === 'bench'
          ? [-1.1, 1.037, 0.155]
          : key === 'jugSpill'
            ? [0.067, 0.16, 0.78]
            : [0, 0.986, 0.385]
}
// Only a successful stroke moves the hand. Both clients use shop time.
export function wipeContact(item, now) {
  const stroke = item?.stroke
  if (!stroke || now < stroke.at || now - stroke.last >= 0.32) return
  const [x, y, z] = wipePoint(stroke.id)
  const t = now - stroke.at
  return {
    x: x + Math.sin(18 * t) * 0.105,
    y, z, vertical: stroke.id === '杯签感应',
    reach: T.MathUtils.smoothstep(t, 0, 0.085) *
      (1 - T.MathUtils.smoothstep(now - stroke.last, 0.2, 0.32)),
  }
}
export function cleaningView(cam, box, round, sign) {
  const teal = 0x19554d
  const panel = (name, y, bg, id) =>
    sign(name, -0.96, y, 0.634, 0.201, 0.133, bg, '#fff6dd', id)
  const offer = [
    panel('洗棒座', 0.69, teal, '装洗棒座'),
    panel('¥' + dockPrice, 0.55, '#ac4528', '装洗棒座'),
  ]
  const button = panel('洗棒', 0.69, teal, '原位洗棒')
  const modes = [
    panel('净·手动', 0.55, '#197851', '开启自洗棒'),
    panel('净·自洗', 0.55, '#126482', '关闭自洗棒'),
  ]
  const lights = ['消毒中', '待洗', '冲洗中', '快到期', '到期了', '排水中'].map(
    (t, i) =>
      panel(
        t,
        0.55,
        ['#76509d', '#b2461b', '#1675a3', '#995600', '#a01424', '#22678e'][i],
        '原位洗棒',
      ),
  )
  const collar = round(-1.1, 0.988, 0, 0.135, 0.05, 0xb6ccca)
  const ring = round(-1.1, 1.016, 0, 0.115, 0.008, teal)
  const streams = Array.from({ length: 8 }, (_, i) => {
    const angle = (Math.PI * i) / 4
    return round(
      -1.1 + 0.095 * Math.sin(angle),
      1.066,
      0.095 * Math.cos(angle),
      0.009,
      0.095,
      0x71e5ff,
    )
  })
  const runoff = runoffView(cam, box, round, sign)
  const x = 2.94
  box(x, 1.05, 0, 0.46, 0.25, 0.5, 0xb6ccca, '清洗站')
  round(x, 1.182, 0, 0.164, 0.016, teal, '清洗站')
  const lamp = round(x + 0.17, 1.203, 0.176, 0.026, 0.05, teal)
  const rod = round(x, 1.34, 0, 0.04, 0.36, 0xd69952)
  const side = round(x + 0.21, 1.18, 0, 0.102, 0.034, teal, '清洗站')
  const spoon = scoopModel(side.parent, box, round)
  spoon.model.position.set(x + 0.21, 1.285, 0)
  spoon.model.rotation.set(1.12, Math.PI, 0)
  const spray = [-1, 0, 1].map((i) =>
    round(x + 0.21 + i * 0.047, 1.26, 0.063, 0.009, 0.114, 0x7ce3ff),
  )
  const jets = Array.from({ length: 8 }, (_, i) =>
    round(
      x + 0.11 * Math.sin(0.785 * i),
      1.24,
      0.11 * Math.cos(0.785 * i),
      0.012,
      0.11,
      0x7ce3ff,
    ),
  )
  const cycleSigns = [
    '冲棒 / 洗勺',
    '冲洗中',
    '消毒中',
    '排水中',
    '点壶取走',
  ].map((label, i) => [
    label,
    sign(
      label,
      x,
      1.066,
      0.256,
      0.44,
      0.135,
      ['#07564a', '#146197', '#704497', '#865321', '#087957'][i],
      '#fff8dc',
      '清洗站',
    ),
  ])
  box(x, 0.6, 0.59, 0.45, 0.14, 0.15, teal, '抹布')
  const showRinse = rinseBasin(box, round, sign, x)
  const folded = box(x, 0.701, 0.59, 0.35, 0.062, 0.145, 0xffc342, '抹布')
  sign('取还抹布', x, 0.6, 0.67, 0.46, 0.135, '#fccc55', '#163d33', '抹布')
  sign('弃板瓜', -3, 0.76, 0.574, 0.37, 0.095, '#963b2c', '#fff2da', '弃板瓜')
  const socket = '洗糖嘴'
  box(x, 0.833, 0.572, 0.45, 0.157, 0.158, teal, socket)
  const stages = ['洗糖嘴', '冲洗中', '消毒中', '排水中', '取净嘴']
  const colors = [0x924215, 0x1c6296, 0x764096, 0x186574, 0x107158]
  const tipSigns = stages.map((text, i) =>
    sign(
      text,
      x - 0.058,
      0.837,
      0.66,
      0.31,
      0.13,
      '#' + colors[i].toString(16),
      '#fff5cd',
      socket,
    ),
  )
  const mount = round(x + 0.153, 0.835, 0.671, 0.052, 0.105, 0x173b3c, socket)
  const joint = round(x + 0.153, 0.857, 0.671, 0.055, 0.043, 0xacf2df, socket)
  const tips = [-1, 1].map((side) => [
    round(side * 0.202, -0.16, -0.422, 0.032, 0.065, 0x203e3b, null, cam),
    round(side * 0.202, -0.15, -0.422, 0.042, 0.024, 0xe58c14, null, cam),
  ])
  const spills = []
  function dots(key, x, y, z, count, id) {
    for (let i = 0; i < count * 3; i++) {
      const a = i * 2.4,
        r = 0.04 + (0.117 * (i % 5)) / 5
      const m = round(
        x + Math.sin(a) * r,
        y + i * 0.0002,
        z + Math.cos(a) * r,
        0.025 + (i % 3) * 0.013,
        0.003,
        i % 2 ? 0xe14b3e : 0xff7961,
        id,
      )
      m.scale.x = 1.45
      spills.push((s) => (m.visible = s.clean[key] * 3 > i))
    }
  }
  dots('board', -3, 1.016, 0, 5, '切瓜')
  dots('bench', -1.1, 0.999, 0.045, 6, '暴锤')
  const showSplash = splashView(cam.parent)
  const scattered = new T.InstancedMesh(
    new T.SphereGeometry(0.014, 10, 8),
    new T.MeshStandardMaterial({ color: 0x552238 }),
    pads.length * 20,
  )
  cam.parent.add(scattered)
  scattered.frustumCulled = false
  const matrix = new T.Matrix4()
  const contact = new T.Vector3(), face = new T.Quaternion()
  const upright = new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2)
  const towels = [towelModel(cam), towelModel(cam)]
  return (s, presses, id) => {
    showRinse(s)
    runoff(s, presses, id)
    showSplash(s)
    const a = s.clean
    const stage = stages.indexOf(tipStage(s))
    tipSigns.forEach((m, i) => (m.visible = i === stage))
    mount.visible = joint.visible = !!stage
    joint.material.color.set(stage === 1 ? 0x70c2ff : stage === 2 ? 0xde9aff : 0xacf2df)
    joint.position.y = 0.85 + (stage === 1 ? Math.sin(s.time * 21) * 0.026 : 0)
    tips.forEach(([tip, band], h) => {
      const c = s.hands[h]
      tip.visible = band.visible = c?.tool === '糖嘴'
      if (tip.visible) band.material.color.set(c.washed ? 0xacf2df : 0xe58c14)
    })
    let count = 0
    for (const [i, n] of Object.entries(a.pearls ?? {})) {
      const [x, z] = pads[i]
      for (let j = 0; j < Math.min(20, n * 10); j++) {
        const r = 0.115 + 0.032 * Math.sin(j * 1.7)
        scattered.setMatrixAt(
          count++,
          matrix.makeTranslation(
            x + r * Math.cos(j * 2.4),
            0.969,
            z + r * Math.sin(j * 2.4),
          ),
        )
      }
    }
    scattered.visible = !!count
    scattered.count = count
    if (count) scattered.instanceMatrix.needsUpdate = true
    const socket = mainSocket(s)
    const remote = socket === '捣棒'
    const washStage = socketStage(s, socket)
    for (const [name, plate] of cycleSigns) plate.visible = name === washStage
    const flowing = socket && socket !== '净壶' && washStage !== '排水中'
    const water = washStage === '消毒中' ? 0xc6a4ff : 0x63d6ff
    offer.forEach((m) => (m.visible = !s.rodWasher))
    collar.visible = ring.visible = button.visible = !!s.rodWasher
    const left = a.rodUntil - s.time
    const state = a.cycle ? 2 : !a.rod ? 0 : left <= 0 ? 4 : left <= 15 ? 3 : 1
    modes.forEach(
      (m, i) =>
        (m.visible = !!s.rodWasher && !state && i === Number(!!s.autoRod)),
    )
    const rodLamp = a.localRod
      ? ({ 消毒中: 0, 排水中: 5 }[rodStage(a)] ?? 2)
      : state
    lights.forEach(
      (m, i) => (m.visible = !!s.rodWasher && !!state && i === rodLamp),
    )
    ring.material.color.set(
      [0x88fa86, 0xff6b21, 0x63d6ff, 0xffce22, 0xff2011][state],
    )
    streams.forEach((m, i) => {
      m.visible = !!a.localRod && a.cycle > 0.4
      if (m.visible) m.scale.y = 1 + 0.38 * Math.sin(i * 3 + s.time * 24)
    })
    lamp.material.color.set(
      socket === '净壶'
        ? 0x4aff80
        : socket
          ? flowing
            ? water
            : 0xffb14c
          : a.rod && !s.rodWasher
            ? 0xff6b21
            : 0x88fa86,
    )
    rod.visible = remote
    const sideStage = scoopStage(a)
    const sideWater = sideStage === '消毒中' ? 0xc6a4ff : 0x63d6ff
    spray.forEach((m, i) => {
      m.visible = !!sideStage && sideStage !== '排水中'
      if (m.visible) m.material.color.set(sideWater)
      m.scale.y = 1 + 0.32 * Math.sin(s.time * 31 + i * 2)
    })
    spoon.model.visible = !!a.scoopWash
    spoon.residue.visible = sideStage === '冲洗中'
    side.material.color.set(sideStage === '排水中' ? 0xffb14c : sideStage ? sideWater : teal)
    folded.visible =
      !s.prepper?.hands.some((c) => c?.tool === '抹布') &&
      !s.partner?.hands.some((c) => c?.tool === '抹布') &&
      !s.hands.some((x) => x?.tool === '抹布')
    jets.forEach((jet, i) => {
      jet.visible = !!flowing
      if (flowing) jet.material.color.set(water)
      jet.scale.y = 1 + 0.55 * Math.sin(i + s.time * 25)
    })
    spills.forEach((update) => update(s))
    towels.forEach((m, h) => {
      m.visible = s.hands[h]?.tool === '抹布'
      if (!m.visible) return
      colorTowel(m, a.cloth)
      m.position.set(h ? 0.21 : -0.21, -0.176, -0.49)
      m.rotation.set(0.55, 0, h ? 0.13 : -0.13)
      const hit = wipeContact(s.hands[h], s.time)
      if (hit) {
        const { x, y, z, vertical, reach } = hit
        m.position.lerp(cam.worldToLocal(contact.set(x, y, z)), reach)
        face.copy(cam.quaternion).invert()
        if (vertical) face.multiply(upright)
        m.quaternion.slerp(face, reach)
      }
    })
    return towels
  }
}

// The landing spot stays in world space even if the cup is picked up.
export function splashView(scene) {
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(1, 9, 6),
    new T.MeshStandardMaterial({ color: 0xff6951, roughness: 0.28 }),
    (pads.length + 1) * 24,
  )
  drops.frustumCulled = false
  scene.add(drops)
  const showLooseIce = looseIceView(scene)
  const matrix = new T.Matrix4()
  return (s) => {
    let n = 0
    showLooseIce(s)
    for (const [spot, stain] of Object.entries(s.clean.splashes ?? {})) {
      const bench = spot === '暴锤'
      const [x, z] = bench ? [-1.1, 0.045] : pads[spot]
      const y = bench ? 1.006 : 0.957
      const age = Math.max(0, s.time - stain.at)
      const prior = age < 0.6 ? Math.max(0, stain.ml - stain.latest) : 0
      for (const old of [true, false]) {
        const ml = old ? prior : stain.ml - prior
        if (ml <= 1e-6) continue
        const count = Math.min(12, 3 + Math.ceil(ml / 6))
        for (let j = 0; j < count; j++) {
          const angle = j * 2.4
          const v = 1.1 + 0.22 * (j % 5)
          const flight = (v + Math.sqrt(v * v + 2 * 9.81 * 0.27)) / 9.81
          const airborne = !old && age < flight
          const t = airborne ? age : flight
          const radius = 0.07 + ((0.041 + 0.012 * (j % 4)) * t) / flight
          const size = airborne
            ? 0.008 + 0.002 * (j % 3)
            : 0.019 + 0.006 * (j % 3)
          drops.setMatrixAt(
            n++,
            matrix
              .makeScale(size, airborne ? size * 1.65 : 0.003, size * 0.84)
              .setPosition(
                x + radius * Math.cos(angle),
                y + 0.27 + v * t - 4.905 * t * t,
                z + radius * Math.sin(angle),
              ),
          )
        }
      }
    }
    drops.visible = n > 0
    drops.count = n
    if (n) drops.instanceMatrix.needsUpdate = true
  }
}

// Hand basin on the near edge, separate from the two tool sockets.
function rinseBasin(box, round, sign, x) {
  const id = '洗手池',
    steel = 0xacc9ca
  box(x, 0.945, 0.43, 0.44, 0.09, 0.33, steel, id)
  box(x, 0.994, 0.43, 0.39, 0.009, 0.28, 0x20545b, id)
  for (const z of [0.275, 0.585]) box(x, 1.02, z, 0.44, 0.06, 0.024, steel, id)
  for (const side of [-1, 1])
    box(x + side * 0.21, 1.02, 0.43, 0.021, 0.06, 0.31, steel, id)
  round(x - 0.168, 1.119, 0.295, 0.019, 0.24, steel, id)
  box(x - 0.168, 1.23, 0.365, 0.04, 0.04, 0.18, steel, id)
  round(x - 0.168, 1.211, 0.45, 0.028, 0.05, 0x254645, id)
  const jet = round(x - 0.121, 1.09, 0.45, 0.013, 0.217, 0x83e6ff)
  jet.rotation.z = Math.atan2(0.094, 0.195)
  const drops = Array.from({ length: 10 }, () =>
    round(x, 1, 0.45, 0.009, 0.016, 0xa5ebfa),
  )
  const labels = [
    '空格洗双手',
    '左手待洗',
    '右手待洗',
    '双手待洗',
    '洗净了',
  ].map((label, i) =>
    sign(
      label,
      x,
      0.965,
      0.607,
      0.43,
      0.107,
      i === 4 ? '#087957' : i ? '#943a1e' : '#155148',
      '#fff8dc',
      id,
    ),
  )
  return (s) => {
    const r = s.clean.rinse
    const t = r?.day === s.day ? s.time - r.at : Infinity
    const active = t >= 0 && t < 0.6
    const washing = [s.staff, s.prepper].some(
      (w) => w?.target === '清洗站' && w.progress > 0,
    )
    const mask = Number(s.clean.hands[0]) + 2 * Number(s.clean.hands[1])
    labels.forEach((m, i) => (m.visible = i === (mask || (active ? 4 : 0))))
    jet.visible = active || washing
    drops.forEach((m, i) => {
      m.visible = jet.visible
      if (!jet.visible) return
      const u = (s.time * 4 + i * 0.31) % 1
      m.position.set(
        x - 0.074 + Math.sin(i * 2.4) * u * 0.106,
        1 + 0.064 * Math.sin(Math.PI * u),
        0.45 + Math.cos(i * 2.4) * u * 0.11,
      )
    })
  }
}
