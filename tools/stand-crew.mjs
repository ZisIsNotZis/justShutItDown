import { ready } from './pearl-velvet.mjs'
import { bookedShop } from './sim/simulate-slush.mjs'
import { act, tick } from '../src/shop.js'
import { strokeTime } from '../src/blender.js'
import assert from 'node:assert/strict'
export function crewOrder(portions = 0) {
  const s = ready(portions === 2 ? 55 : undefined)
  s.money += 56
  for (const id of ['请店员', '接杯架', '加装洗缸']) act(s, id, 1)
  act(s, '搅拌机', 0)
  tick(s, 1)
  if (portions) {
    s.pearlLessons = { [portions]: { day: 1, id: 1, cup: 1 } }
    s.staff.portionDuty = true
  } else act(s, '珍珠锅', 0)
  act(s, '接杯架', 0)
  return s
}
function blendToStand(s, use, n) {
  use('取杯', '标签机', '加瓜', 1, '茶阀')
  tick(s, 1.875)
  if (s.open) use('茶阀')
  use(1, '糖泵', '加冰', '加冰', '加冰', '搅拌机')
  assert.equal(s.blender.mix?.ice, 3)
  tick(s, strokeTime)
  use('接杯架')
  assert.equal(s.blender.cup.label.n, n)
  tick(s, 4.5 + strokeTime)
}
export function slushShift(start = 15) {
  const s = bookedShop()
  s.money += 56
  const use = (...ids) => ids.forEach((id) => act(s, id, 0))
  use('接杯架', '加装洗缸', '请店员', '店员装袋')
  act(s, '接杯区域', 1)
  const open = s.time
  tick(s, start)
  const pickups = []
  for (let n = 1; n <= 4; n++) {
    blendToStand(s, use, n)
    for (let i = 0; i < 40 && s.blender.cup; i++) tick(s, 0.1)
    if (s.blender.cup) break
    pickups.push(s.time - open)
    if (s.blender.until) tick(s, s.blender.until - s.time)
  }
  tick(s, Math.max(10, 70 + open - s.time))
  return { s, pickups }
}
export function crossStart(margin = 9, pad = 12, dual = false) {
  const s = bookedShop()
  // Shorten the reservation before printing either label.
  Object.assign(s.book.queue[0], { qty: 2, left: 2, note: '两杯一起取' })
  s.money += 56
  const use = (...ids) => ids.forEach((id) => act(s, id, 0))
  use('接杯架', '加装洗缸', '请店员', '店员装袋')
  act(s, '接杯区域', 1)
  use('请店员')
  if (dual) use('接杯区域', '接杯区域', '接杯区域')
  tick(s, 25)
  for (let n = 1; n <= 2; n++) {
    blendToStand(s, use, n)
    if (n === 1) {
      use('接杯架', pad)
      assert.equal(s.slots[pad]?.label.n, 1)
      tick(s, 3)
    }
  }
  tick(s, s.slots[pad].slushUntil - margin - s.time)
  use('请店员')
  return s
}
export function crossShift(margin = 9, player, pad = 12, dual = false) {
  const s = crossStart(margin, pad, dual)
  const origin = s.staff.walked
  const trace = []
  for (let i = 0; i < 150; i++) {
    tick(s, 0.1, player)
    const w = s.staff
    const id = w.task + String(w.target)
    if (trace.at(-1)?.id !== id) trace.push({ id, t: i })
    if (w.packed === 2) break
  }
  return { s, trace, walked: s.staff.walked - origin }
}
