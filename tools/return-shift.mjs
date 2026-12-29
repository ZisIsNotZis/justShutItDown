import { act, fresh, tick } from '../src/shop.js'
export function returned(s, ice, tea = 300) {
  s.hands[0] = { fruit: true, ice, tea, hits: 4, lid: true, until: 250 }
  tick(s, 1)
  act(s, '标签机', 0)
  const result = act(s, '出餐', 0)
  if (s.hands[0]?.tainted) {
    act(s, '倒掉', 0)
    act(s, '清洗站', 0)
  }
  return result
}
export function remakeShift() {
  const s = fresh()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  returned(s, false)
  tick(s, 6)
  returned(s, true, 200)
  tick(s, 8)
  return s
}
