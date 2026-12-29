import { fresh, tick, act } from '../src/shop.js'
export function pinkOrder(locals = 15) {
  const s = fresh()
  s.book.locals = locals
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  s.melon = 1
  s.fruitDates = [103]
  s.tea = 1500
  s.teaDate = 130
  s.auto = s.sensor = true
  for (const id of ['鲜奶', '取杯', '标签机', '加瓜', '暴锤', '暴锤', '暴锤'])
    act(s, id, 0)
  return s
}
export function ready() {
  const s = pinkOrder()
  for (const id of ['暴锤', '鲜奶', '糖泵', 1]) act(s, id, 0)
  tick(s, 2)
  for (const id of [1, '加冰', '封杯']) act(s, id, 0)
  return s
}
export function sunsetBase() {
  const s = pinkOrder(13)
  s.sensor = s.auto = false
  for (const id of [
    '暴锤',
    '鲜奶',
    '糖泵',
    '糖泵',
    '加冰',
    2,
    '取杯',
    1,
    '茶阀',
  ])
    act(s, id, 0)
  tick(s, 1.875)
  if (s.open) act(s, '茶阀', 0)
  act(s, 1, 0)
  return s
}
