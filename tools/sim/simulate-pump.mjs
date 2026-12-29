import { fresh, act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
export function station(tea = 1500) {
  const s = fresh()
  s.money = 200
  act(s, '五杯锤', 0)
  act(s, '大口阀', 0)
  s.tea = tea
  s.teaDate = 360
  act(s, '大口阀', 0)
  tick(s, 6)
  for (let i = 3; i <= 7; i++)
    s.slots[i] = { ...cup(), fruit: true, until: 220 }
  return s
}

import { pair } from '../mixed-sugar.mjs'
export function mixedPump() {
  const s = pair()
  s.money = 380
  act(s, '接单开关', 0)
  act(s, 6, 0)
  act(s, 7, 1)
  for (let pad = 3; pad < 6; pad++) {
    act(s, '取杯', 0)
    act(s, '标签机', 0)
    if (pad !== 4) Object.assign(s.hands[0], { fruit: true, until: 230 })
    act(s, pad, 0)
  }
  for (const key of ['五杯锤', '大口阀', '定量壶嘴', '读签秤']) act(s, key, 0)
  s.tea = 1500
  s.teaDate = 290
  act(s, '大口阀', 0)
  tick(s, 6)
  if (s.jug.running) act(s, '大口阀', 0)
  return s
}
