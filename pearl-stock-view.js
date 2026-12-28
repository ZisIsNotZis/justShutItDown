import { Group } from 'three'
import { shelfLimit, boxCount, dryCredit, dryMoving } from './pearl-stock.js'
export function dryView(cam, box, plate, dryHands) {
  const ink = 0x193d42,
    cream = 0xffe8ba,
    brown = 0x703b27
  const rack = '干珠架',
    dock = '收干珠'
  box(2.25, 0.15, 2.75, 0.62, 0.032, 0.2, ink, rack)
  const packets = Array.from({ length: shelfLimit }, (_, i) => {
    const x = 2.25 + (i - 2.5) * 0.095
    return [
      box(x, 0.26, 2.75, 0.087, 0.19, 0.115, brown, rack),
      box(x, 0.298, 2.75, 0.089, 0.048, 0.12, cream, rack),
    ]
  })
  plate('干珠架', 2.25, 0.178, 2.64, 0.44, 0.09, '#164f61', '#fff4d1', rack)
  const orders = [
    '订干珠 4 袋 ¥5',
    '干珠配送中',
    '制冰机旁收货',
    '点下方补货',
    '赊干珠 1 袋 ¥2',
  ].map((label, i) =>
    plate(
      label,
      2.25,
      0.442,
      2.78,
      0.595,
      0.124,
      i === 4 ? '#b33c23' : i === 0 ? '#85411c' : '#116657',
      '#fff4d1',
      i === 4 ? '赊干珠' : '订干珠',
    ),
  )
  box(-2.055, 0.92, 3.15, 0.31, 0.046, 0.44, ink, dock)
  box(-2.055, 0.46, 3.22, 0.25, 0.92, 0.1, ink, dock)
  plate('收干珠', -2.055, 0.858, 2.91, 0.315, 0.13, '#85411c', '#fff4d1', dock)
  const carton = (...args) => dryCarton(box, ...args)
  const cargo = carton(-2.055, 1.019, 3.12, undefined, dock)
  const held = [-0.226, 0.226].map((x) => {
    const g = new Group()
    cam.add(g)
    dryHands.push(g)
    const show = carton(0, 0, 0, g, null)
    return (count) => {
      g.position.set(x, -0.209, -0.544)
      g.visible = !!count
      show(count)
    }
  })
  return (s) => {
    const b = s.dry
    cargo(b.eta === 0 ? b.dock : 0)
    const state = dryCredit(s)
      ? 4
      : b.eta === null
        ? dryMoving(s)
          ? 3
          : 0
        : b.eta
          ? 1
          : 2
    orders.forEach((m, i) => (m.visible = i === state))
    packets.forEach(([bag, band], i) => {
      bag.visible = band.visible = i < b.count
      band.material.color.setHex(i < b.consigned ? cream : 0x3cbba5)
    })
    held.forEach((show, h) =>
      show(s.hands[h]?.tool === '干珠盒' ? s.hands[h].count : 0),
    )
  }
}

export function dryCarton(box, x, y, z, parent, id) {
  const ink = 0x193d42,
    brown = 0x703b27
  const base = box(x, y, z, 0.262, 0.144, 0.2, 0xc59458, id, parent)
  const strip = box(x, y, z, 0.064, 0.148, 0.204, ink, id, parent)
  const packs = Array.from({ length: boxCount }, (_, i) =>
    box(
      x + (i - 1.5) * 0.06,
      y + 0.103,
      z,
      0.054,
      0.077,
      0.153,
      brown,
      id,
      parent,
    ),
  )
  return (count) => {
    base.visible = strip.visible = !!count
    packs.forEach((m, i) => (m.visible = i < count))
  }
}
