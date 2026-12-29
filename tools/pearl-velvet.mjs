import { counter } from './velvet-fixture.mjs'
import { act, tick } from '../src/shop.js'
import { finishPearls } from '../src/simulate-prep.js'
export function pearlMorning(motor = false) {
  const s = counter('velvet', motor ? 360 : 130)
  if (motor)
    for (const id of ['计件器', '珍珠搅拌器', '珍珠提篮器']) act(s, id, 0)
  const use = (id) => act(s, id, 0)
  use('珍珠锅')
  if (motor) {
    tick(s, 22)
    return s
  }
  for (let i = 0; i < 3; i++) {
    tick(s, 0.25)
    use('珍珠锅')
  }
  tick(s, 18)
  finishPearls(s)
  return s
}
export function pearlCounter(seed, drink = 'pearlVelvet', motor = false) {
  const s = pearlMorning(motor)
  const use = (id) => act(s, id, 0)
  use('上架' + drink)
  if (drink === 'hotPearl') s.book.locals = 2
  else if (seed != null) Object.assign(s.book, { seed, locals: 4 })
  use('接单开关')
  tick(s, 27)
  use('接单开关')
  return s
}
export function ready(seed, motor = false) {
  const s = pearlCounter(seed, 'pearlVelvet', motor)
  const use = (id) => act(s, id, 0)
  for (const id of ['鲜奶', '取杯', '标签机', '加瓜', 1, '茶阀']) use(id)
  tick(s, s.slots[1].label.extraPearls ? 85 / 80 : 1.625)
  if (s.open) use('茶阀')
  for (const id of [1, '鲜奶', '糖泵', '加冰']) use(id)
  return s
}

// The next identical order sits closer to the operator than the receiver.
export function receivingPair() {
  const s = ready(55)
  for (let i = 0; i < 2; i++) {
    act(s, '珍珠盒', 1)
    tick(s, 0.44)
  }
  act(s, '搅拌机', 0)
  tick(s, 1)
  act(s, 9, 0)
  const o = s.book.queue[0]
  o.left = o.qty = 2
  s.slots[9].label.qty = 2
  act(s, '取杯', 0)
  s.hands[0].label = { ...s.slots[9].label, n: 2 }
  act(s, 8, 0)
  return s
}

export function pearlSlush(seed = 6) {
  const s = pearlCounter(seed, 'pearlSlush')
  for (const id of ['取杯', '标签机', '加瓜', 1, '茶阀']) act(s, id, 0)
  tick(s, (s.slots[1].label.extraPearls ? 90 : 135) / 80)
  if (s.open) act(s, '茶阀', 0)
  for (const id of [1, '糖泵', '加冰', '加冰', '加冰']) act(s, id, 0)
  return s
}
