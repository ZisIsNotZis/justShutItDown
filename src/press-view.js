import * as T from 'three'
import {
  pose,
  home,
  pumpPrice,
  pressPrice,
  triggerPrice,
  washPhase,
  washTimerPrice,
  washSteps,
  singleWashDue,
} from './press.js'
export function pressView(scene, box, round, sign) {
  const ink = 0x193a39,
    yellow = 0xffba29,
    steel = 0xc7d9db
  const buy = sign(
    '五杯锤 ¥' + pressPrice,
    -1.4,
    0.69,
    0.614,
    0.64,
    0.146,
    '#ffcb46',
    '#153c35',
    '五杯锤',
  )
  const run = sign(
    '五杯锤 · 启停',
    -1.4,
    0.69,
    0.614,
    0.64,
    0.146,
    '#166055',
    '#fff5da',
    '五杯锤',
  )
  const rim = sign(
    '偏心锤 · 启停',
    -1.4,
    0.69,
    0.614,
    0.64,
    0.146,
    '#166055',
    '#fff5da',
    '五杯锤',
  )
  const sensor = (text, color) =>
    sign(text, -1.943, 0.69, 0.622, 0.39, 0.146, color, '#fff6da', '单杯感应')
  const offer = sensor('单杯感应 ¥' + triggerPrice, '#994119')
  const enabled = sensor('单杯感应 开', '#087464')
  const disabled = sensor('单杯感应 关', '#46575b')
  const timerSign = (name, color) =>
    sign(name, -1.943, 0.51, 0.622, 0.39, 0.146, color, '#fff6da', '定时洗锤')
  const timerOffer = timerSign('定时洗锤 ¥' + washTimerPrice, '#994119')
  const timerOn = timerSign('定时洗锤 开', '#087464')
  const timerOff = timerSign('定时洗锤 关', '#46575b')
  const cycleSigns = washSteps.map((name) => [name, timerSign(name, '#15689a')])
  const wash = sign(
    '洗锤头',
    home,
    0.51,
    0.614,
    0.43,
    0.146,
    '#166055',
    '#fff5da',
    '洗锤头',
  )
  const key = (name, color) =>
    sign(name, -1.4, 0.495, 0.622, 0.64, 0.15, color, '#fff6da', '联动泵')
  const upgrade = key('联动泵 ¥' + pumpPrice, '#9b4719')
  const linked = key('捣瓜 + 分茶', '#11627a')
  const read = key('按签分茶', '#145989')
  const fault = key('停机 · 核对杯签', '#ae321b')
  const filling = key('五签齐 · 接茶', '#03637a')
  const armed = key('五杯齐 · 自启', '#037156')
  const stop = key('停止联动', '#af3322')
  const rail = new T.Group()
  scene.add(rail)
  box(-1.56, 0.869, 0.578, 1.91, 0.094, 0.057, ink, null, rail)
  box(-1.56, 0.873, 0.611, 1.88, 0.024, 0.014, steel, null, rail)
  round(home, 1.005, 0.42, 0.102, 0.17, ink, null, rail)
  const eye = box(-2.04, 0.873, 0.622, 0.25, 0.035, 0.015, ink, null, rail)
  const water = round(home, 1.09, 0.42, 0.09, 0.018, 0x50cdeb, null, rail)
  // The wash cup is stationary. Spray follows the wash clock even across a reload.
  const spray = new T.Group()
  rail.add(spray)
  spray.position.set(home, 1.09, 0.42)
  const drops = Array.from({ length: 12 }, (_, i) => {
    const d = round(
      0,
      0,
      0,
      0.006,
      0.014,
      i % 2 ? 0xb3f8ff : 0x52d7ef,
      null,
      spray,
    )
    const angle = (i * Math.PI) / 6
    return { d, dx: Math.cos(angle), dz: Math.sin(angle) }
  })
  const head = new T.Group()
  rail.add(head)
  box(-0.122, 1.145, 0.581, 0.049, 0.625, 0.068, ink, null, head)
  box(-0.035, 1.468, 0.491, 0.23, 0.124, 0.247, yellow, null, head)
  const lamp = round(0, 1.554, 0.49, 0.049, 0.05, ink, null, head)
  const piston = round(0, 1.406, 0.42, 0.026, 0.31, steel, null, head)
  const tip = round(0, 1.283, 0.42, 0.067, 0.051, ink, null, head)
  const pump = new T.Group()
  head.add(pump)
  box(0.088, 1.42, 0.427, 0.082, 0.13, 0.116, 0x096875, null, pump)
  round(0.072, 1.345, 0.42, 0.019, 0.137, steel, null, pump)
  const jet = round(0.056, 1.18, 0.42, 0.009, 0.21, 0xdc8a28, null, pump)
  jet.rotation.z = -0.16
  const pipe = box(-1.15, 0.85, 0.596, 2.45, 0.03, 0.037, 0x096875)
  return (s) => {
    const p = s.press
    const phase = washPhase(s)
    timerOffer.visible = !!p && !phase && p.timedWash == null
    timerOn.visible = !phase && p?.timedWash === true
    timerOff.visible = !phase && p?.timedWash === false
    for (const [name, plate] of cycleSigns) plate.visible = phase === name
    offer.visible = !!p && p.trigger == null
    enabled.visible = p?.trigger === true
    disabled.visible = p?.trigger === false
    buy.visible = !p
    run.visible = !!p && !p.rim
    rim.visible = !!p?.rim
    wash.visible = rail.visible = !!p
    upgrade.visible = !!p && !!s.jug && !p.pump
    linked.visible = !!p?.pump && !p.linked && !s.jug?.scales
    fault.visible = !!p?.rowFault && !p.linked
    read.visible = !!p?.pump && !p.linked && !!s.jug?.scales && !p.rowAuto && !p.rowFault
    armed.visible = !!p?.rowAuto && !p.linked && !p.rowFill
    filling.visible = !!p?.rowFill && !p.linked
    stop.visible = !!p?.linked
    pump.visible = pipe.visible = !!p?.pump
    jet.visible = p?.stage === 'dose'
    if (!p) return
    eye.visible = p.trigger != null
    eye.material.color.set(
      !p.trigger
        ? ink
        : singleWashDue(s)
          ? 0xff391c
          : p.stage === 'idle'
            ? 0x48ff9f
            : yellow,
    )

    const [x, depth] = pose(s)
    head.position.x = x
    // The narrow shoe travels sideways only while above the rim.
    const offset = p.edge ? (p.side ?? -1) * 0.044 * Math.min(1, depth * 8) : 0
    piston.position.x = tip.position.x = offset
    tip.scale.x = tip.scale.z = p.rim ? 0.66 : 1
    piston.position.y = 1.447 - depth * 0.245
    tip.position.y = 1.283 - depth * 0.245
    tip.material.color.set(
      p.dirtyUntil && (!phase || phase === washSteps[0]) ? 0xaf322e : ink,
    )
    water.visible = !!phase
    spray.visible = phase === washSteps[0]
    if (phase) {
      const left = p.next - s.time
      water.scale.setScalar(Math.max(0, Math.min(1, left / 0.55, (3 - left) * 4)))
      water.material.color.set(phase === washSteps[1] ? 0x99fff4 : 0x50cdeb)
      if (spray.visible)
        for (const [i, { d, dx, dz }] of drops.entries()) {
          const t = ((3 - left) * 4 + i * 0.387) % 1
          const r = 0.081 - 0.032 * t
          d.position.set(dx * r, 0.34 * t * (1 - t), dz * r)
        }
    }
    lamp.material.color.set(
      water.visible
        ? 0x21c3fe
        : p.dirtyUntil && p.dirtyUntil <= s.time
          ? 0xff2011
          : p.dirtyUntil && p.dirtyUntil <= s.time + 16
            ? yellow
            : p.stage === 'idle'
              ? 0x49eda3
              : yellow,
    )
  }
}
