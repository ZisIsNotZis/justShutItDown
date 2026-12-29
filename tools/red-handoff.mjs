import { pair } from './mixed-sugar.mjs'
import { act } from '../src/shop.js'
export function redHandoff() {
  const s = pair(false)
  s.money = 140
  s.book.queue[1].pickupAt = 95
  for (const [h, c] of s.hands.entries()) {
    const line = { drink: 'blackMilk', sugar: h + 1, ice: false }
    s.book.queue[1].items[h + 2] = line
    Object.assign(c.label, line)
    act(s, 8 + h, h)
  }
  for (const id of ['请店员', '店员装袋', '店员奶糖', '鲜奶', '打包袋', '甲位'])
    act(s, id, 0)
  return s
}

export function redTeam(double = true) {
  const s = redHandoff()
  for (const id of ['请备料员', '店员备瓜', '烧水机']) act(s, id, 0)
  if (double) for (let i = 0; i < 3; i++) act(s, '接杯区域', 0)
  return s
}

// Pre-stage the two non-red drinks so the shop can settle the entire order.
export function redCollection() {
  const s = redTeam()
  for (const [n, contents] of [
    [1, { tea: 380 }],
    [2, { tea: 300, fruit: true, hits: 4, ice: true }],
  ]) {
    act(s, '取杯', 0)
    act(s, '选签2/' + n, 0)
    Object.assign(s.hands[0], contents, { lid: true, until: 160 })
    act(s, '甲位', 0)
  }
  return s
}
