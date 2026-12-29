import { act, tick } from '../src/shop.js'
import { shoot } from './sim/simulate-photo.mjs'
import { install } from '../src/labels.js'
// The photographer requests an extra pink tea. Place the matching pair after the snow ticket.
export function spillPhoto(extraSugar = false) {
  const s = shoot()
  const o = s.book.queue[0]
  const [sunset, pink, snow, latte] = o.items
  o.items = [
    extraSugar ? { ...pink, sugar: 1 } : sunset,
    snow,
    pink,
    { ...pink },
    latte,
  ]
  o.qty = o.left = o.items.length
  o.note = '加一杯西瓜鲜奶茶，摄影师也要。'
  install(s)
  tick(s, 1)
  for (const id of [
    '取杯',
    '标签机',
    '加瓜',
    '暴锤',
    '暴锤',
    '暴锤',
    '暴锤',
    '鲜奶',
    '糖泵',
    '糖泵',
    '加冰',
    2,
  ])
    act(s, id, 0)
  for (const id of ['取杯', 1, '茶阀']) act(s, id, 1)
  tick(s, 1.875)
  for (const id of ['茶阀', 1]) act(s, id, 1)
  for (let i = 0; i < 15; i++) {
    tick(s, 0.1)
    act(s, '分茶2', 1)
  }
  act(s, 3, 1)
  for (const id of [2, '封杯', '摇匀']) act(s, id, 0)
  return s
}
