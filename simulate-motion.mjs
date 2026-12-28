import { fresh, act, tick } from './shop.js'
import { cup } from './prep.js'
import { moveStation } from './layout.js'
export function five(back = false) {
  const s = fresh()
  s.money = 100
  s.book.visits = 3
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  if (back) {
    moveStation(s, '加冰')
    moveStation(s, '后台')
  }
  for (let i = 8; i <= 12; i++) {
    s.hands[0] = { ...cup(), fruit: true, hits: 4, tea: 300, until: 150 }
    act(s, '标签机', 0)
    act(s, i, 0)
  }
  return s
}
