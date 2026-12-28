import { heaterX, refillFace } from './counter-controls.js'
import { capacity } from './boiler.js'
export function boilerView(box, sign) {
  const x = heaterX,
    id = '烧水机'
  box(x, 1.39, -0.342, 0.36, 0.91, 0.31, 0x819ea3, id)
  box(x, 1.4, -0.17, 0.34, 0.86, 0.046, 0x203f40, id)
  box(x, 1.855, -0.333, 0.375, 0.055, 0.34, 0x183136, id)
  const lights = Array.from({ length: capacity * 2 }, (_, i) =>
    box(
      x + (i % 2 ? 0.059 : -0.059),
      1.238 + Math.floor(i / 2) * 0.069,
      -0.131,
      0.117,
      0.046,
      0.025,
      0x263739,
      id,
    ),
  )
  const off = sign(
    '烧水开关',
    x,
    1.678,
    -0.135,
    0.336,
    0.128,
    '#b33c23',
    '#fff3da',
    id,
  )
  const on = sign(
    '烧水中',
    x,
    1.678,
    -0.135,
    0.336,
    0.128,
    '#f9b949',
    '#172e32',
    id,
  )
  const full = sign(
    '已烧满',
    x,
    1.678,
    -0.135,
    0.336,
    0.128,
    '#146154',
    '#fff3da',
    id,
  )
  const idle = sign(
    '只取余水',
    x,
    1.678,
    -0.135,
    0.336,
    0.128,
    '#173c3c',
    '#fff3da',
    id,
  )
  const auto = sign(
    '自动补水',
    ...refillFace,
    0.326,
    0.115,
    '#146154',
    '#fff3da',
    '补水开关',
  )
  const plan = sign(
    '按单烧水',
    ...refillFace,
    0.326,
    0.115,
    '#2652aa',
    '#fff3da',
    '补水开关',
  )
  const hold = sign(
    '已停补',
    ...refillFace,
    0.326,
    0.115,
    '#f9b949',
    '#172e32',
    '补水开关',
  )
  return (s) => {
    const b = s.boiler
    auto.visible = !b.hold && b.limit == null
    plan.visible = !b.hold && b.limit != null
    hold.visible = !!b.hold
    off.visible = !b.on
    full.visible = b.on && b.litres === capacity
    on.visible = b.on && !full.visible && !b.hold
    const paused = b.on && !full.visible && b.hold
    idle.visible = !!paused
    lights.forEach((m, i) =>
      m.material.emissive.setHex(
        !b.on
          ? 0
          : i < 2 * b.litres
            ? 0x37dfbc
            : Math.floor(i / 2) === Math.floor(b.litres) && !b.hold
              ? 0xd9761a
              : 0,
      ),
    )
  }
}
