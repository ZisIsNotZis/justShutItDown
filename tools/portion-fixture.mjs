import { fresh, act, tick } from '../src/shop.js'
import { prepareFive } from '../src/simulate-prep.js'

export function stagedFruit(tray = false, right = false) {
  const s = fresh()
  s.money = 100
  s.book.visits = 3
  if (tray) s.layout.加瓜 = '后台'
  prepareFive(s)
  for (const id of ['接单开关', '接单开关']) act(s, id, 0)
  tick(s, 1)
  for (const id of ['五连杯', '标签机']) {
    act(s, id, 0)
    for (let i = 3; i <= 7; i++) act(s, i + (right ? 5 : 0), 0)
  }
  act(s, '请备料员', 0)
  act(s, '店员备瓜', 0)
  return s
}
