import { fresh, act, tick } from '../../src/shop.js'
import { prepareFive } from '../../src/simulate-prep.js'
export function fullTray() {
  const s = fresh()
  s.layout.加瓜 = '后台'
  s.money = 90
  prepareFive(s)
  for (const id of ['切配机', '取瓜', '洗瓜']) act(s, id, 0)
  tick(s, 2)
  for (const id of ['洗瓜', '切瓜']) act(s, id, 0)
  tick(s, 3)
  return s
}
