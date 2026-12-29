import { fresh, act, tick } from '../../src/shop.js'
export function snowOrder(pearl = false, double = false) {
  const s = fresh()
  if (double) s.book.seed = 46
  s.book.locals = double ? 4 : pearl ? 21 : 5
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 26.5)
  act(s, '接单开关', 0)
  return s
}
