import { fresh, act, tick } from '../src/shop.js'
export function pair(installed = true) {
  const s = fresh()
  s.book.locals = 8
  if (installed) act(s, '读签头', 0)
  act(s, '接单开关', 0)
  tick(s, 30)
  for (const h of [0, 1]) {
    act(s, '取杯', h)
    act(s, '选签2/' + (h + 3), h)
  }
  return s
}

// Two cups from the same office order. Both still need milk and syrup.
export function handover(installed = true, open = true) {
  const s = pair(installed)
  s.money = 70
  s.hands[1].pearls = 1
  for (const h of [0, 1]) {
    s.hands[h].tea = 220
    s.hands[h].until = 160
    act(s, 8 + h, h)
  }
  if (open) act(s, '鲜奶', 0)
  act(s, '请店员', 0)
  return s
}
