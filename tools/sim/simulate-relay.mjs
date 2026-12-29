import { station } from './simulate-pump.mjs'
import { act, tick } from '../../src/shop.js'
export function relay() {
  const s = station()
  s.money = 100
  s.book.visits = 3
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  act(s, '标签机', 0)
  for (let i = 3; i <= 7; i++) act(s, i, 0)
  act(s, '联动泵', 0)
  act(s, '请店员', 0)
  return s
}
