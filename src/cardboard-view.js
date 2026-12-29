import { rackLimit } from './cardboard.js'
export function bundle(box, parent, x, y, z) {
  const pack = box(x, y, z, 0.34, 0.012, 0.22, 0xb07b46, null, parent)
  const tape = box(x + 0.07, y, z, 0.032, 0.014, 0.223, 0x277558, null, parent)
  return (c) => {
    pack.visible = tape.visible = c?.tool === '纸板捆'
    if (pack.visible) pack.scale.y = tape.scale.y = c.count
  }
}
export function rack(box, sign, cam) {
  const id = '旧纸板'
  box(-4.245, 0.75, 1.54, 0.21, 0.045, 0.63, 0x174536, id)
  for (const z of [1.24, 1.84])
    box(-4.245, 0.89, z, 0.21, 0.3, 0.03, 0x174536, id)
  box(-4.15, 0.85, 1.54, 0.022, 0.19, 0.63, 0xde9b32, id)
  sign(
    '纸板 → 后门回收',
    -4.137,
    0.85,
    1.54,
    0.58,
    0.135,
    '#174536',
    '#fff8da',
    id,
  ).rotation.y = Math.PI / 2
  const sheets = Array.from({ length: rackLimit }, (_, i) =>
    box(
      -4.339 + i * 0.0056,
      0.979 + (i % 3) * 0.009,
      1.54,
      0.0056,
      0.42,
      0.53,
      i % 2 ? 0xa86c36 : 0xd2995d,
      id,
    ),
  )
  const grips = [-1, 1].map((side) =>
    bundle(box, cam, side * 0.265, -0.21, -0.55),
  )
  return (s) => {
    sheets.forEach((m, i) => (m.visible = i < s.supply.flats))
    grips.forEach((show, h) => show(s.hands[h]))
  }
}
