import { bankPrice, capacity, bankSize } from './ice-limits.js'
import { returnDirty, returnStage } from './ice-batches.js'
import { reach } from './handoff.js'
import { tipFraction } from './ice-fall.js'
import * as T from 'three'
import { cubeLife, solidFraction } from './cup-ice.js'
import { twinIcePrice } from './twin-ice.js'
import { bucketHeld } from './ice.js'
export function showStoredIce(meshes, count, ages) {
  meshes.forEach((m, i) => {
    m.visible = i < count
    if (m.visible)
      m.scale.setScalar(
        ages?.[i] ? Math.cbrt(Math.max(0, 1 - ages[i] / cubeLife)) : 1,
      )
  })
}
export function iceView(cam, box, round, sign) {
  const x = -2.64,
    id = '制冰机',
    steel = 0xadc3cd,
    blue = 0x286685
  box(x, 0.56, 3.22, 0.83, 1.12, 0.61, steel, id)
  box(x, 1.32, 3.42, 0.83, 0.46, 0.21, blue, id)
  box(x, 1.12, 3.09, 0.78, 0.055, 0.46, 0x233c42, id)
  for (let i = 0; i < 7; i++)
    box(x, 0.22 + i * 0.056, 2.905, 0.6, 0.022, 0.032, blue, id)
  sign(
    '制冰机 · 取桶 / 加冰',
    x,
    1.427,
    3.306,
    0.758,
    0.155,
    '#184864',
    '#fffce8',
    id,
  ).rotation.y = Math.PI
  sign(
    '提四份冰',
    x - 0.135,
    0.63,
    2.892,
    0.54,
    0.146,
    '#ffe394',
    '#183c50',
    '四份冰',
  ).rotation.y = Math.PI
  const chute = ['退冰槽净', '洗退冰槽', '冲洗', '消毒', '排水'].map((label, i) => {
    const plate = sign(label, x - 0.135, 0.425, 2.875, 0.53, 0.133,
      i === 1 ? '#b64027' : '#086866', '#fffce8', '洗退冰槽')
    plate.rotation.y = Math.PI
    return plate
  })
  const blocks = Array.from({ length: 24 }, (_, i) =>
    box(
      x + ((i % 6) - 2.5) * 0.113,
      1.198 + Math.floor(i / 18) * 0.11,
      3.086 + ((Math.floor(i / 6) % 3) - 1) * 0.122,
      0.106,
      0.105,
      0.108,
      0x9ee5ff,
      id,
    ),
  )
  const bankX = x + 0.095
  const bank = [
    box(bankX, 1.59, 3.26, 0.535, 0.075, 0.46, steel, '扩容仓'),
    box(bankX, 1.82, 3.45, 0.535, 0.42, 0.07, blue, '扩容仓'),
    box(bankX, 2.04, 3.26, 0.535, 0.055, 0.46, steel, '扩容仓'),
    ...[-1, 1].map(side => box(bankX + side * 0.25, 1.82, 3.26, 0.035, 0.42, 0.46, blue, '扩容仓')),
  ]
  const iceBank = Array.from({ length: bankSize }, (_, i) =>
    box(bankX + ((i % 4) - 1.5) * 0.114, 1.724 + Math.floor(i / 4) * 0.113, 3.18, 0.105, 0.105, 0.11, 0x9ee5ff, '扩容仓'))
  const bankCards = ['扩容仓 ¥' + bankPrice, '上仓 · 停蓄', '上仓 · 蓄冰', '上仓 · 已满'].map((label, i) => {
    const card = sign(label, bankX, 1.606, 3.015, 0.535, 0.129,
      i === 1 ? '#89401e' : '#165777', '#fffce8', '扩容仓')
    card.rotation.y = Math.PI
    return card
  })
  const bucket = round(x + 0.26, 0.872, 2.824, 0.136, 0.259, blue, id)
  // Leave the upper cabinet face clear for the ordinary bucket grip.
  const signs = [
    '装双口 ¥' + twinIcePrice,
    '跟单 · 后机优先',
    '跟单 · 前台优先',
  ].map((t, i) => {
    const m = sign(
      t,
      x - 0.12,
      0.969,
      2.892,
      0.528,
      0.136,
      i ? '#006653' : '#175579',
      '#fffcdd',
      '装双口',
    )
    m.rotation.y = Math.PI
    return m
  })
  const heads = [1, -1].map((side) => {
    const cx = x - 0.12 + side * 0.134
    const housing = box(cx, 0.851, 2.838, 0.2, 0.096, 0.132, blue, '装双口')
    const rim = round(cx, 0.793, 2.822, 0.06, 0.032, steel, '装双口')
    const light = round(cx, 0.842, 2.76, 0.019, 0.022, 0x8ddfea)
    light.rotation.x = Math.PI / 2
    return (on, lit) => {
      housing.visible = rim.visible = light.visible = on
      light.material.color.set(lit ? 0xffe15c : 0x8ddfea)
    }
  })
  const hands = [-1, 1].map((side) => {
    return bucketModel(cam, box, round, [side * 0.265, -0.277, -0.635])
  })
  const draw = (s) => {
    const installed = s.iceBank != null
    for (const part of bank) part.visible = installed
    const n = installed ? Math.max(0, s.ice.reserve - capacity) : 0
    showStoredIce(iceBank, n)
    const state = !installed ? 0 : !s.iceBank ? 1 : n === bankSize ? 3 : 2
    bankCards.forEach((card, i) => (card.visible = i === state))
    const m = s.twinIce
    signs.forEach(
      (sign, i) => (sign.visible = i === (m?.front ? 2 : Number(!!m))),
    )
    heads.forEach((show, h) =>
      show(!!m, m?.day === s.day && s.time - m.at < 0.36 && m.amounts[h]),
    )
    const stage = returnStage(s.ice)
    const index = stage ? 2 + ['冲洗', '消毒', '排水'].indexOf(stage) : +returnDirty(s.ice)
    chute.forEach((plate, i) => (plate.visible = i === index))
    showStoredIce(blocks, s.ice.reserve, s.ice.reserveAges)
    hands.forEach((f, h) => f(s.hands[h], s.time, reach(s, h, true)))
    bucket.visible = !bucketHeld(s)
  }
  draw.buckets = hands.map((f) => f.model)
  return draw
}

export function iceClip(parent, box) {
  const clip = new T.Group()
  parent.add(clip)
  const orange = 0xf39b39
  box(0, -0.045, 0.129, 0.103, 0.022, 0.09, orange, null, clip)
  for (const x of [-0.046, 0.046])
    box(x, 0, 0.129, 0.011, 0.088, 0.09, orange, null, clip)
  box(0, 0, 0.171, 0.103, 0.088, 0.01, orange, null, clip)
  return clip
}

export function doserModel(parent, box, side = 0) {
  const g = new T.Group()
  parent.add(g)
  if (side) g.position.set(side * 0.216, -0.18, -0.51)
  const steel = 0x286685
  box(0, -0.045, 0, 0.196, 0.022, 0.176, steel, null, g)
  for (const x of [-0.092, 0, 0.092])
    box(x, 0, 0, 0.012, 0.088, 0.176, steel, null, g)
  for (const z of [-0.084, 0, 0.084])
    box(0, 0, z, 0.18, 0.088, 0.01, steel, null, g)
  box(0, -0.063, 0.009, 0.094, 0.018, 0.133, 0xf39b39, null, g)
  box(0, -0.104, 0.041, 0.044, 0.09, 0.043, steel, null, g)
  const ice = Array.from({ length: 4 }, (_, i) =>
    box(
      ((i % 2) - 0.5) * 0.092,
      0.019,
      (Math.floor(i / 2) - 0.5) * 0.084,
      0.069,
      0.08,
      0.064,
      0xb9f4ff,
      null,
      g,
    ),
  )
  const clip = iceClip(g, box)
  ice.push(box(0, 0.019, 0.128, 0.069, 0.08, 0.064, 0xb9f4ff, null, clip))
  const water = ice.map((m) =>
    box(
      m.position.x,
      0,
      m.position.z,
      0.077,
      0.06,
      0.071,
      0x459ebb,
      null,
      m.parent,
    ),
  )
  let count = 0,
    at = -1
  let scoopAt = -1,
    held = false,
    paired = false
  const draw = (c, time, other, offer = 0) => {
    g.visible = c?.tool === '冰斗'
    if (!g.visible) {
      count = 0
      held = false
      return
    }
    clip.visible = !!c.extra
    if (side && held && paired && c.count > count) scoopAt = time
    held = true
    paired = other?.tool === '冰桶'
    if (c.count < count) {
      at = time
    }
    count = c.count
    const pulse = Math.sin(Math.PI * Math.min(1, (time - at) / 0.15))
    if (side) {
      const scoop = Math.sin(
        Math.PI * Math.min(1, Math.max(0, (time - scoopAt) / 0.24)),
      )
      const age = time - (c.tippedAt ?? -1)
      const tip = tipFraction(other, age, c.tippedAt)
      g.position.set(
        side * (0.216 - 0.376 * scoop),
        -0.18 + 0.13 * scoop,
        -0.51 - 0.11 * scoop,
      )
      g.position.x += (-side * 0.132 - g.position.x) * tip
      g.position.y += (0.089 - g.position.y) * Math.min(1, tip * 1.55)
      g.position.z += (-0.58 - g.position.z) * tip
      g.position.x -= side * 0.063 * offer
      g.position.y += 0.086 * offer
      g.position.z -= 0.12 * offer
      g.rotation.z = side * (1.94 * tip * tip - 0.43 * scoop * (1 - tip))
    }
    g.rotation.x = 0.34 + 0.33 * pulse - (side ? 0 : offer * 0.61)
    ice.forEach((m, i) => {
      const loaded = c.iceAt ? c.iceAt[i] != null : i < count
      const fraction = loaded ? solidFraction(c, i, time) : 0
      m.visible = fraction > 0
      water[i].visible = loaded && fraction < 0.98
      if (!loaded) return
      const size = Math.cbrt(fraction)
      m.scale.setScalar(size)
      m.position.y = 0.019 + 0.008 * (1 - size)
      water[i].scale.y = 1 - fraction
      water[i].position.y = -0.033 + 0.03 * (1 - fraction)
    })
  }
  draw.model = g
  return draw
}

export function bucketModel(parent, box, round, position) {
  const steel = 0xadc3cd,
    blue = 0x286685
  const g = new T.Group()
  parent.add(g)
  g.position.set(...position)
  round(0, 0, 0, 0.144, 0.213, blue, null, g)
  round(0, 0.106, 0, 0.149, 0.021, steel, null, g)
  for (const side of [-1, 1])
    box(side * 0.143, 0.12, 0, 0.012, 0.204, 0.015, steel, null, g)
  box(0, 0.222, 0, 0.298, 0.014, 0.015, steel, null, g)
  box(0, 0.222, 0, 0.147, 0.032, 0.032, blue, null, g)
  const pieces = Array.from({ length: 12 }, (_, i) =>
    box(
      ((i % 3) - 1) * 0.061,
      0.127,
      (Math.floor(i / 3) - 1.5) * 0.057,
      0.048,
      0.044,
      0.05,
      0xaceaff,
      null,
      g,
    ),
  )
  const surface = round(0, 0.117, 0, 0.136, 0.003, 0x184863, null, g)
  const draw = (c, now, offer = 0) => {
    g.visible = c?.tool === '冰桶'
    if (!g.visible) return
    g.position.set(
      position[0] * (1 - 0.36 * offer),
      position[1] + 0.047 * offer,
      position[2] - (parent.isCamera ? 0.1 : 0.18) * offer,
    )
    let water = 0
    pieces.forEach((m, i) => {
      const solid = i < c.count ? solidFraction(c, i, now) : 0
      if (i < c.count) water += 1 - solid
      m.visible = solid > 0
      if (m.visible) {
        m.scale.setScalar(Math.cbrt(solid))
        m.position.y = 0.117 + 0.01 * m.scale.y
      }
    })
    surface.material.color.setHex(water > 0.3 ? 0x459ebb : 0x184863)
  }
  draw.model = g
  return draw
}
