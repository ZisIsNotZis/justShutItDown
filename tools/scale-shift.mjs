import { career } from './sim/simulate-career.mjs'
import { act, tick } from '../src/shop.js'
import { cup } from '../src/prep.js'

// Start a real five-cup booking with the work through muddling staged.
export function scaleShift() {
  const { s } = career({ shifts: 3 })
  s.money = 162
  s.ledger.opening = 16200
  s.tea = 3000
  s.teaDate = 360
  for (const id of [
    '大口阀',
    '定量壶嘴',
    '读签秤',
    '请店员',
    '接杯区域',
    '接杯区域',
    '接单开关',
    '接单开关',
  ])
    act(s, id, 0)
  tick(s, 3)
  for (let i = 3; i < 8; i++) {
    s.hands[0] = { ...cup(), fruit: true, hits: 4, until: 240 }
    act(s, '标签机', 0)
    act(s, i, 0)
  }
  return s
}
