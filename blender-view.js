import { menuFaces } from './counter-controls.js'
import { cupContents } from './cup-contents.js'
import { sticker } from './paper.js'
import { flagged } from './freshness.js'
import { alternatives, availableSuggestion } from './suggestions.js'
import { stationAudio } from './station-audio.js'
import { tapAudio } from './tap-audio.js'
import * as T from 'three'
import { fluid, fillSurface, tiltSlope } from './decant-view.js'
import { menu, volume } from './drinks.js'
import {
  blenderFlow,
  blenderPrice,
  blendSeconds,
  rinsePrice,
  standPrice,
  standPoint,
  rinseTime,
  cleanStage,
  cleanSeconds,
} from './blender.js'
const x = standPoint.x,
  z = 3.19,
  lipY = 1.714,
  lipZ = 3.137,
  nozzleZ = standPoint.z
export function blenderGrip(g, h) {
  const side = h ? 1 : -1
  const pool = new T.Mesh(
    fluid(),
    new T.MeshBasicMaterial({ color: 0xff9188, side: T.DoubleSide }),
  )
  g.add(pool)
  const target = new T.Vector3(),
    offset = new T.Vector3(),
    rotation = new T.Quaternion(),
    inverse = new T.Quaternion()
  const yaw = new T.Quaternion().setFromAxisAngle(
    new T.Vector3(0, 1, 0),
    Math.PI,
  )
  const axis = new T.Vector3(0, 0, 1)
  return (s, c) => {
    const flow = c?.atBlender && blenderFlow(s)
    pool.visible = !!flow && flow.inCup > 0.1
    if (!flow) return
    const { out, reach, inCup } = flow
    pool.position.y = flow.base
    const slope = out ? 0 : tiltSlope(inCup)
    fillSurface(pool.geometry, side, slope, out ? 0 : reach, inCup * 0.0004)
    rotation
      .setFromAxisAngle(axis, side * Math.atan((slope * g.scale.y) / g.scale.x))
      .premultiply(yaw)
    if (out) target.set(x, 0.927, nozzleZ)
    else {
      offset
        .set(-side * 0.088, 0.278, 0)
        .multiply(g.scale)
        .applyQuaternion(rotation)
      target.set(x, lipY, lipZ).sub(offset)
    }
    // Once the last drop clears the lip, swing outside the casing before
    // lowering the upright cup under the nozzle.
    const dock = s.blender.flow.dock && flow.fraction === 1
    if (dock) {
      const t = 1 - reach
      target.lerp(standPoint, t)
      target.z -= 0.41 * Math.sin(Math.PI * t)
      rotation.slerp(yaw, Math.min(1, 2 * t))
    }
    g.parent.worldToLocal(target)
    g.parent.getWorldQuaternion(inverse).invert()
    g.position.lerp(target, dock ? 1 : reach)
    g.quaternion.slerp(rotation.premultiply(inverse), dock ? 1 : reach)
  }
}
export function blenderView(box, round, sign) {
  const id = '搅拌机',
    ink = 0x153d3c
  const tag = (t, y, key = id, bg = '#17594d') => {
    const m = sign(t, x, y, 2.86, 0.49, 0.117, bg, '#fff6d9', key)
    m.rotation.y = Math.PI
    return m
  }
  box(x, 0.45, z, 0.5, 0.9, 0.64, ink)
  box(x, 0.91, z, 0.51, 0.033, 0.66, 0xbfcecc)
  const offer = tag('搅拌机 ¥' + blenderPrice, 1.04, id, '#ad4027')
  function listing(key, name, closed) {
    const tag = (text, keyId, bg = '#17594d') => {
      const m = sign(text, ...menuFaces[key], bg, '#fff6d9', keyId)
      m.rotation.y = Math.PI
      return m
    }
    const price = ' ¥' + menu[key].price / 100
    const on = tag(name + price, '下架' + key)
    const off = tag(closed ?? '开卖' + name + price, '上架' + key, '#ab3525')
    const signs = alternatives[key].map((to) => [
      to,
      tag('改推' + menu[to].name, '上架' + key, '#ab3525'),
    ])
    return (s) => {
      const next = availableSuggestion(s, key)
      on.showRemaining(s.book.remaining?.[key])
      on.visible = !!s.blender && !s.book.off?.[key]
      off.visible = !!s.blender && !on.visible && !next
      for (const [to, m] of signs) m.visible = !!s.blender && next === to
    }
  }
  const listings = [
    listing('velvet', menu.velvet.name, '绵瓜 · 已下架'),
    listing('slush', menu.slush.name, '开卖冰沙 ¥12'),
    listing('pearlVelvet', '珍珠绵瓜'),
    listing('pearlSlush', '珍珠冰沙'),
  ]
  const buyRinse = tag('自洗 ¥' + rinsePrice, 0.812, '加装洗缸', '#196179')
  const auto = tag('接完自洗', 0.812, '加装洗缸', '#156253')
  const rinsing = tag('自动冲洗中', 0.812, '加装洗缸', '#147bb4')
  const buyStand = tag('接杯架 ¥' + standPrice, 0.502, '接杯架', '#196179')
  const dock = round(x, 0.907, nozzleZ, 0.142, 0.04, ink, '接杯架')
  const rails = [-1, 1].map((side) =>
    box(
      x + side * 0.115,
      0.922,
      nozzleZ + 0.055,
      0.022,
      0.071,
      0.19,
      0xf4bb47,
      '接杯架',
    ),
  )
  const link = box(x, 0.89, nozzleZ + 0.13, 0.21, 0.054, 0.26, ink, '接杯架')
  const latch = box(
    x,
    0.899,
    nozzleZ - 0.133,
    0.178,
    0.041,
    0.027,
    0x11503e,
    '接杯架',
  )
  const cradle = new T.Group()
  cradle.rotation.y = Math.PI
  cradle.position.copy(standPoint)
  dock.parent.add(cradle)
  const shell = round(0, 0.14, 0, 0.098, 0.28, 0xe0f7ff, '接杯架', cradle)
  shell.material.transparent = true
  shell.material.opacity = 0.32
  shell.material.depthWrite = false
  const contents = cupContents(cradle, false, box, round)
  const label = sticker(cradle, 0, 0.14, 0.101, 0.145)
  const pour = new T.Mesh(
    fluid(),
    new T.MeshBasicMaterial({ color: 0xff9188, side: T.DoubleSide }),
  )
  cradle.add(pour)
  let previousLamp
  function showStand(s, flow, moves, audio, camera) {
    const b = s.blender,
      c = b?.cup
    buyStand.visible = !!b && !b.stand
    for (const m of [dock, ...rails, link, latch]) m.visible = !!b?.stand
    cradle.visible = !!c && !moves.some((m) => m?.id === '接杯架' && !m.taking)
    const lamp = !c
      ? 'empty'
      : flagged(s, c) ||
          c.slushUntil <= s.time ||
          b.mix?.until <= s.time ||
          b.mix?.slushUntil <= s.time
        ? 'blocked'
        : c.blended
          ? 'ready'
          : 'waiting'
    latch.material.emissive.set(
      {
        empty: 0x00898a,
        blocked: 0xe11708,
        ready: 0x24e186,
        waiting: 0xff9804,
      }[lamp],
    )
    if (
      audio &&
      previousLamp &&
      previousLamp !== lamp &&
      (lamp === 'ready' || lamp === 'blocked')
    ) {
      bus ??= stationAudio(audio)
      bus.locate(camera, x, nozzleZ)
      const notes = lamp === 'ready' ? [880, 1320] : [440, 330, 220]
      notes.forEach((hz, i) => {
        const osc = audio.createOscillator(),
          amp = audio.createGain(),
          at = audio.currentTime + i * 0.095
        osc.frequency.value = hz
        amp.gain.setValueAtTime(0.001, at)
        amp.gain.exponentialRampToValueAtTime(0.068, at + 0.007)
        amp.gain.exponentialRampToValueAtTime(0.001, at + 0.17)
        osc.connect(amp).connect(bus.input)
        osc.start(at)
        osc.stop(at + 0.18)
      })
    }
    previousLamp = lamp
    if (!c) return
    label(c.label)
    contents.fill(s, c)
    pour.visible = !!b.flow?.stand && flow.inCup > 0.1
    if (pour.visible) {
      pour.position.y = flow.base
      fillSurface(pour.geometry, 1, 0, 0, flow.inCup * 0.0004)
    }
  }
  const jets = Array.from({ length: 6 }, (_, i) => {
    const angle = (i * Math.PI) / 3
    const dx = Math.cos(angle),
      dz = Math.sin(angle)
    const tip = round(
      x + dx * 0.134,
      1.568,
      z + dz * 0.134,
      0.016,
      0.026,
      0x116c81,
      id,
    )
    const jet = round(
      x + dx * 0.098,
      1.41,
      z + dz * 0.098,
      0.006,
      0.306,
      0xcafaff,
      id,
    )
    jet.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      new T.Vector3(dx * 0.072, 0.29, dz * 0.072).normalize(),
    )
    return { tip, jet }
  })
  const programs = [
    '果料 · 洗缸消毒',
    '奶料 · 洗缸消毒',
    '循环清洗',
    '缸内消毒',
    '排水中',
  ].map((name, i) =>
    tag(name, 0.66, '冲洗搅拌机', i < 2 ? '#8b4410' : '#424088'),
  )
  const clean = tag('弃料 / 冲洗', 0.66, '冲洗搅拌机', '#a03826')
  const body = box(x, 1.046, z, 0.422, 0.234, 0.482, 0xdf542f, id)
  const panel = tag('倒料 · 搅打', 1.04)
  const lamp = box(x, 1.138, 2.944, 0.32, 0.035, 0.026, ink, id)
  const ring = round(x, 1.19, z, 0.179, 0.061, ink, id)
  const jar = round(x, 1.409, z, 0.168, 0.382, 0x98e0ee, id)
  Object.assign(jar.material, {
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  })
  const lid = round(x, 1.626, z, 0.184, 0.054, ink, id)
  const knob = round(x, 1.68, z, 0.053, 0.056, 0xffb644, id)
  const handle = box(x - 0.2, 1.431, z, 0.046, 0.255, 0.081, ink, id)
  const links = [1.32, 1.54].map((y) =>
    box(x - 0.174, y, z, 0.094, 0.036, 0.082, ink, id),
  )
  const liquid = round(x, 1.35, z, 0.15, 0.26, 0xff8090, id)
  const chunks = Array.from({ length: 9 }, (_, i) =>
    box(x, 1.44, z, 0.051, 0.044, 0.052, i % 3 ? 0xd93035 : 0xfff4e0, id),
  )
  const spout = box(x, 1.286, 2.902, 0.066, 0.066, 0.382, ink, id)
  const outlet = round(x, 1.239, nozzleZ, 0.043, 0.071, 0xfabc3d, id)
  const stream = round(x, 0, 0, 0.019, 1, 0xff9689)
  let motor, splash, bus
  return (s, audio, camera, moves = []) => {
    const b = s.blender
    for (const draw of listings) draw(s)
    offer.visible = !b
    for (const m of [
      clean,
      spout,
      outlet,
      body,
      panel,
      lamp,
      ring,
      jar,
      lid,
      knob,
      handle,
      ...links,
    ])
      m.visible = !!b
    for (const m of [buyRinse, auto, rinsing])
      m.position.y = b?.stand ? 0.65 : 0.812
    clean.position.y = b?.stand ? 0.49 : 0.66
    const stage = cleanStage(s)
    const program = stage
      ? ['循环清洗', '缸内消毒', '排水中'].indexOf(stage) + 2
      : b?.contact && !b.mix && !b.dirty && !b.flow && !b.cup
        ? Number(b.contact === '奶')
        : -1
    programs.forEach((m, i) => {
      m.position.y = clean.position.y
      m.visible = i === program
    })
    clean.visible = !!b && program < 0
    buyRinse.visible = !!b && !b.sprayer
    auto.visible = !!b?.sprayer && !b.autoCycle
    rinsing.visible = !!b?.autoCycle
    const running = !!b?.until
    const wash = running && !b.mix
    const phase = wash
      ? 1 - (b.until - s.time) / (stage ? cleanSeconds(b) : rinseTime)
      : 0
    const water = wash ? Math.min(1, phase * 4, (1 - phase) * 4) : 0
    jets.forEach(({ tip, jet }, i) => {
      tip.visible = !!b?.sprayer
      jet.visible = !!b?.sprayer && wash && phase < 0.77
      if (jet.visible)
        jet.scale.x = jet.scale.z = 1 + 0.35 * Math.sin(48 * s.time + i)
    })
    const flow = blenderFlow(s)
    showStand(s, flow, moves, audio, camera)
    const open = flow && !flow.out ? Math.min(1, flow.reach * 2) : 0
    const angle = open * 1.43
    lid.rotation.x = knob.rotation.x = angle
    lid.position.set(
      x,
      1.626 + 0.18 * Math.sin(angle),
      z + 0.18 * (1 - Math.cos(angle)),
    )
    knob.position.set(
      x,
      lid.position.y + 0.056 * Math.cos(angle),
      lid.position.z + 0.056 * Math.sin(angle),
    )
    stream.visible = !!flow && flow.fraction > 0 && flow.fraction < 1
    if (stream.visible) {
      const top = flow.out ? 1.204 : lipY
      const bottom = flow.out
        ? 0.927 + flow.base + flow.inCup * 0.0004
        : 1.22 + flow.inJar * 0.00062
      stream.position.set(x, (top + bottom) / 2, flow.out ? nozzleZ : lipZ)
      stream.scale.y = top - bottom
      stream.scale.x = stream.scale.z = 0.75 + 0.2 * Math.sin(47 * s.time)
    }
    if (audio && (running || stream.visible)) {
      bus ??= stationAudio(audio)
      bus.locate(camera, x, flow?.out ? nozzleZ : z)
    }
    if (wash && audio) {
      splash ??= tapAudio(audio, bus.input)
      splash.update({ tea: water * 320 }, true)
    } else if (stream.visible && audio) {
      splash ??= tapAudio(audio, bus.input)
      splash.update({ tea: flow.out ? flow.inCup : flow.inJar }, !flow.out)
    } else splash?.stop()
    if (audio && running && !motor) {
      const osc = audio.createOscillator(),
        gain = audio.createGain()
      osc.type = 'triangle'
      gain.gain.value = 0.045
      osc.connect(gain).connect(bus.input)
      osc.start()
      motor = osc
    }
    if (motor) {
      if (!running || !audio) {
        motor.stop()
        motor = null
      } else
        motor.frequency.value =
          (b.mix?.ice === 3
            ? 166 + 28 * Math.sin(6 * s.time)
            : b.mix
              ? 136
              : 90) +
          11 * Math.sin(21 * s.time)
    }
    lamp.material.emissive.set(
      b?.mix?.slushUntil <= s.time
        ? 0xff2400
        : wash
          ? 0x00acff
          : running || flow
            ? 0xff9109
            : b?.mix
              ? 0x22ff80
              : b?.dirty
                ? 0xff2400
                : 0x184341,
    )
    const t = s.time,
      progress = running && b.mix ? 1 - (b.until - t) / blendSeconds(b.mix) : 1
    liquid.visible = !!(b?.mix || b?.dirty)
    const depth = (flow ? flow.inJar : b?.mix ? volume(b.mix) : 0) * 0.00062
    liquid.scale.y = wash
      ? 0.045 + 0.78 * water
      : b?.mix
        ? (depth / 0.26) * (running ? 1 + 0.08 * Math.sin(t * 32) : 1)
        : 0.045
    liquid.position.y = 1.22 + 0.13 * liquid.scale.y
    liquid.material.color.set(
      stage === '缸内消毒'
        ? 0x94b6ff
        : running && !b.mix
          ? 0xafdfed
          : b?.mix?.ice === 3
            ? 0xff525d
            : 0xff8591,
    )
    liquid.rotation.x = running ? 0.1 * Math.sin(t * 26) : 0
    chunks.forEach((m, i) => {
      if (flow && !flow.out) {
        const f = (flow.fraction - i * 0.085) * 4
        m.visible = f > 0 && f < 1
        if (!m.visible) return
        m.scale.setScalar(0.8)
        m.material.color.set(i % 3 ? 0xd93035 : 0xccecff)
        m.position.set(
          x + 0.028 * Math.sin(i * 9),
          lipY - (lipY - 1.22 - depth) * f * f,
          lipZ,
        )
        m.rotation.set(f * 6, i, f * 4)
        return
      }
      m.visible = running
      if (!running) return
      const a = t * 14 + i * 2.4
      m.position.set(
        x + 0.11 * Math.cos(a),
        (b.mix ? 1.22 + depth : 1.23 + water * 0.207) +
          0.047 * Math.sin(a * 1.6) * (wash ? water : 1),
        z + 0.11 * Math.sin(a),
      )
      m.rotation.set(a, a * 0.7, 0)
      m.scale.setScalar(b.mix ? 1 - progress : 0.35 * water)
      m.material.color.set(!b.mix || i % 3 === 0 ? 0xfff4e0 : 0xd93035)
    })
  }
}
