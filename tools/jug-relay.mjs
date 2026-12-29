import { room } from '../src/coop.js'
import { act, tick } from '../src/shop.js'
import { cup } from '../src/prep.js'

// The same opening drives the two-seat browser and host tests.
export function relayShop() {
  const s = room()
  s.positions[0].yaw = -Math.PI / 2
  s.positions[1].yaw = Math.PI / 2
  s.money = 100
  s.tea = 3000
  s.teaDate = 300
  for (const id of ['大口阀', '定量壶嘴', '大口阀']) act(s, id, 0)
  tick(s, 6)
  act(s, '大口阀', 0)
  act(s, '鲜奶', 0)
  act(s, '壶座', 0)
  for (const id of ['定量奶壶', '鲜奶', '鲜奶', '鲜奶']) act(s, id, 1)
  for (const i of [8, 9, 10, 11]) s.slots[i] = cup()
  act(s, '分茶8', 0, 0.1)
  act(s, 9, 1)
  tick(s, 0.5)
  return s
}
