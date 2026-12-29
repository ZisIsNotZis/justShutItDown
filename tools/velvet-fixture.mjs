import { act, tick, fresh } from '../src/shop.js'
// Seed only the investment budget. Use ordinary station actions for all ingredients.
export function counter(drink = 'velvet', budget = 130) {
  const s = fresh()
  s.money = budget
  s.ledger.opening = Math.round(budget * 100)
  const seq = (...ids) => ids.forEach((id) => act(s, id, 0))
  seq('搅拌机', '下架melon', '烧水机', '取瓜', '洗瓜')
  if (drink === 'slush') seq('下架velvet', '上架slush')
  tick(s, 2)
  seq('洗瓜', '切瓜')
  for (let i = 0; i < 7; i++) {
    tick(s, 0.25)
    seq('切瓜')
  }
  seq('小茶包', '泡茶')
  tick(s, 8)
  seq('泡茶')
  return s
}
export function prepared(drink = 'velvet') {
  const s = counter(drink)
  const seq = (...ids) => ids.forEach((id) => act(s, id, 0))
  seq('接单开关')
  tick(s, 27)
  seq(
    '接单开关',
    ...(drink === 'slush' ? [] : ['鲜奶']),
    '取杯',
    '标签机',
    '加瓜',
    1,
    '茶阀',
  )
  tick(s, 1.875)
  if (s.open) seq('茶阀')
  if (drink === 'slush') seq(1, '糖泵')
  else seq(1, '鲜奶', '糖泵', '加冰')
  return s
}
