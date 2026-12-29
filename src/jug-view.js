import { padMatches } from './order-finder.js'
import { fixedPads as pads } from './prep.js'
import { reached } from './valve-sensor.js'
import { jugTrayCapacity } from './runoff.js'
import * as T from 'three'
import { tiltView } from './decant-view.js'
import { nozzlePrice, settings, scalePrice, scaleError } from './jug-meter.js'
import { jugPrice, jugCapacity, jugDepth, jugSignal } from './jug.js'

export const jugOutlet = { x: 0.067, z: 0.654 }
const x = jugOutlet.x
export function jugModel(parent, box, round, h = null, peer = false) {
  const g = new T.Group()
  parent.add(g)
  const side = h === 0 ? -1 : 1
  const dock = h === null
  const sink = dock && peer
  const id = sink ? '取净壶' : dock ? '壶座' : null
  g.scale.set(1.28, 1.04, 1.28)
  const shell = round(0, 0.139, 0, 0.097, 0.278, 0xc5f5fc, id, g)
  Object.assign(shell.material, {
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
  })
  const rim = new T.Mesh(
    new T.TorusGeometry(0.096, 0.0055, 8, 32),
    new T.MeshStandardMaterial({ color: 0x176575 }),
  )
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.275
  g.add(rim)
  const liquid = round(0, 0.01, 0, 0.087, 0.01, 0xd18e2e, null, g)
  for (const y of [0.067, 0.232])
    box(side * 0.113, y, 0, 0.064, 0.02, 0.032, 0x176575, id, g)
  box(side * 0.139, 0.15, 0, 0.021, 0.18, 0.032, 0x176575, id, g)
  for (let i = 1; i <= 5; i++)
    box(
      0,
      i * 0.052,
      0.097,
      i === 5 ? 0.065 : 0.039,
      0.004,
      0.005,
      0x123043,
      null,
      g,
    )
  const meter = box(0, 0.263, 0.1, 0.12, 0.047, 0.031, 0xfcb623, null, g)
  const track = box(0, 0.264, 0.12, 0.1, 0.028, 0.008, 0x132e34, null, g)
  const lamp = box(0, 0.264, 0.126, 0.092, 0.02, 0.006, 0x17ffe4, null, g)
  const tilt = dock ? null : tiltView(parent, g, h, liquid, round)
  return (item, time, pad, fine, setting) => {
    const jug = item?.tool === '分茶壶'
    if (tilt) tilt(jug ? item : null, jug ? pad : null, fine)
    g.visible = jug
    if (!jug) return
    meter.visible = track.visible = lamp.visible = item.doseLeft != null
    if (meter.visible) {
      const left = item.doseLeft
      const width = left ? Math.max(0.035, left / setting) : 0.18
      lamp.scale.x = width
      lamp.position.x = left ? 0.046 * (width - 1) : 0
      lamp.material.color.set(
        !left ? 0xff3020 : item.tea + 1e-8 < left ? 0xffc000 : 0x00ffd2,
      )
    }
    if (sink) {
      g.position.set(2.94, 1.478, 0.066)
      g.rotation.x = Math.PI
    } else if (dock) g.position.set(x, 0.148, 0.655)
    else if (pad == null)
      g.position.set(...(peer ? [0, -0.142, 0] : [side * 0.246, -0.335, -0.68]))
    const depth = jugDepth(item.tea)
    liquid.scale.y = 100 * depth
    liquid.position.y = depth / 2
    liquid.visible = depth > 0 && pad == null
    rim.material.color.set(item.until <= time ? 0xbd3b29 : 0x176575)
    return g
  }
}
export function jugView(scene, cam, box, round, sign, anchors = []) {
  const plate = (label, bg) =>
    sign(label, x, 0.695, 0.622, 0.494, 0.15, bg, '#fff9da', '大口阀')
  const buy = plate('壶＋阀 ¥' + jugPrice, '#a54721')
  const run = plate('大口阀 · 开', '#196876')
  const signals = {
    dry: plate('断流 · 等茶', '#974317'),
    resume: plate('来茶 · 续接', '#126242'),
    expired: plate('过期 · 洗壶', '#942032'),
  }
  const stop = plate('关大口阀', '#c6321c')
  const stand = box(x, 0.129, 0.654, 0.4, 0.038, 0.268, 0x154451, '壶座')
  const base = box(x, 0.372, 0.56, 0.405, 0.464, 0.034, 0x113631, '壶座')
  const tap = box(x, 0.56, 0.645, 0.064, 0.115, 0.18, 0x537579, '大口阀')
  const returnSign = sign(
    '放回茶壶',
    x,
    0.354,
    0.591,
    0.366,
    0.115,
    '#196876',
    '#fff9da',
    '壶座',
  )
  const stream = round(x, 0.403, jugOutlet.z, 0.019, 0.21, 0xde8e30)
  const sink = jugModel(scene, box, round, null, true)
  const washing = { tool: '分茶壶', tea: 0 }
  const jug = jugModel(scene, box, round)
  const hands = [0, 1].map((h) => jugModel(cam, box, round, h))
  const puddle = round(x, 0.151, 0.674, 0.11, 0.006, 0xb26a24, '壶座')
  const drip = box(x, 0.089, 0.794, 0.117, 0.132, 0.008, 0xb26a24, '壶座')
  const sheet = round(x - 0.047, 0.296, 0.776, 0.014, 0.293, 0xd18e2e)
  const crest = round(x - 0.047, 0.431, 0.761, 0.026, 0.017, 0xe7a83a)
  const spillBead = round(x - 0.047, 0.305, 0.79, 0.012, 0.027, 0xf6bd4f)
  const dial = [null, ...settings].map((n) =>
    sign(
      n == null
        ? '定量壶嘴 ¥' + nozzlePrice
        : n
          ? '每份 ' + n + ' ml'
          : '自由倒',
      -0.405,
      0.445,
      0.594,
      0.415,
      0.139,
      n == null ? '#c84920' : '#046464',
      '#fff6d5',
      '定量壶嘴',
    ),
  )
  const controls = ['两排秤 ¥' + scalePrice, '读签秤 · 关', '读签秤 · 开'].map(
    (title, i) =>
      sign(
        title,
        -0.405,
        0.265,
        0.594,
        0.415,
        0.139,
        i === 2 ? '#046464' : '#275371',
        '#fff6d5',
        '读签秤',
      ),
  )
  const lights = pads
    .slice(3)
    .map(([x, z]) => box(x, 0.953, z + 0.117, 0.129, 0.023, 0.022, 0x31d7ff))
  // Keep the centre light free for dose status, including a red stop.
  const amber = new T.MeshBasicMaterial({ color: 0xffcb24, side: T.DoubleSide })
  const halo = new T.RingGeometry(0.106, 0.123, 36)
  const arrow = new T.ShapeGeometry(
    new T.Shape([
      new T.Vector2(-0.024, 0.028),
      new T.Vector2(0.024, 0),
      new T.Vector2(-0.024, -0.028),
      new T.Vector2(-0.012, 0),
    ]),
  )
  const markers = pads.slice(3).map(([x, z]) => {
    const marker = new T.Group()
    const ring = new T.Mesh(halo, amber)
    ring.rotation.x = -Math.PI / 2
    marker.add(ring)
    for (const side of [-1, 1]) {
      const chevron = new T.Mesh(arrow, amber)
      chevron.position.set(side * 0.096, 0.001, 0.131)
      chevron.rotation.z = side < 0 ? 0 : Math.PI
      marker.add(chevron)
    }
    marker.position.set(x, 0.96, z)
    scene.add(marker)
    return marker
  })
  let clicks
  let previous = 0
  return (s, tilted, audio, fine, teaOutput, focus) => {
    const amount = s.jug?.dock?.tea ?? 0
    const spill = s.clean.jugSpill || 0
    puddle.visible = spill > 0
    sheet.visible =
      crest.visible =
      spillBead.visible =
        !!s.jug?.running && amount >= jugCapacity
    if (sheet.visible) {
      spillBead.position.y = 0.43 - 0.27 * ((s.time * 4) % 1) ** 2
      sheet.scale.x = 1.3 + 0.16 * Math.sin(s.time * 27)
    }
    drip.visible = sheet.visible && spill >= jugTrayCapacity
    puddle.scale.x = Math.min(1.8, 0.8 + spill / 200)
    if (audio && s.jug?.running && previous < 1350 && amount >= 1350) {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        now = audio.currentTime
      osc.frequency.setValueAtTime(840, now)
      osc.frequency.setValueAtTime(1120, now + 0.09)
      gain.gain.setValueAtTime(0.09, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32)
      osc.connect(gain).connect(teaOutput)
      osc.start(now)
      osc.stop(now + 0.33)
    }
    previous = amount
    const j = s.jug
    controls.forEach(
      (m, i) =>
        (m.visible =
          j?.setting != null &&
          i === (j.scales == null ? 0 : j.scales ? 2 : 1)),
    )
    lights.forEach((m, k) => {
      markers[k].visible = padMatches(s, k + 3, focus)
      m.visible = !!j?.scales
      if (!m.visible) return
      const i = k + 3,
        c = s.slots[i]
      const error = c && scaleError(s, i)
      const color = !c
        ? 0x526561
        : !error
          ? 0x31d7ff
          : error === reached
            ? 0x27ea80
            : 0xff4739
      // Shape also conveys state without depending on hue.
      m.scale.x =
        !c?.label || c.lid ? 0.2 : error === reached ? 1 : error ? 0.28 : 0.62
      m.material.color.setHex(color)
      m.material.emissive.setHex(color).multiplyScalar(0.46)
    })
    dial.forEach(
      (m, i) =>
        (m.visible = !!j && !j.scales && i === settings.indexOf(j.setting) + 1),
    )
    const count = j?.clicks ?? 0
    if (audio && clicks != null && count > clicks) {
      const osc = audio.createOscillator(),
        gain = audio.createGain(),
        t = audio.currentTime
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(1380, t)
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.055)
      gain.gain.setValueAtTime(0.12, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11)
      osc.connect(gain).connect(audio.destination)
      osc.start(t)
      osc.stop(t + 0.12)
    }
    clicks = count
    buy.visible = !j
    const signal = jugSignal(s)
    signals.dry.visible = signal === 'dry'
    signals.resume.visible = signal === 'resume'
    signals.expired.visible = signal === 'expired'
    run.visible = !!j && !j.running && !signal
    stop.visible = stream.visible = !!j?.running
    base.visible = stand.visible = tap.visible = !!j
    returnSign.visible = !!j && !j.dock && !j.wash
    sink(j?.wash ? washing : j?.sink, s.time, null, false, j?.setting)
    jug(j?.dock, s.time, null, false, j?.setting)
    hands.forEach((draw, h) =>
      (anchors[h] = draw(s.hands[h], s.time, tilted[h], fine, j?.setting)),
    )
  }
}
