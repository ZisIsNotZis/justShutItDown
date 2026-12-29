import { fresh, act, tick } from '../src/shop.js'
export function missedIce() {
  const s = fresh()
  s.book.locals = 9
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  s.tea = 1500
  s.teaDate = 130
  for (const id of ['取杯', '标签机', '糖泵', 1, '茶阀']) act(s, id, 1)
  tick(s, 4.125)
  for (const id of ['茶阀', 1, '封杯']) act(s, id, 1)
  return s
}
