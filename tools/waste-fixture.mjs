import { fresh, act, tick } from '../src/shop.js'
export function missedBags(s = fresh()) {
  s.book.visits = 3
  s.book.contracts = 2
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 17)
  for (const bay of ['甲位', '乙位']) {
    act(s, '打包袋', 0)
    act(s, bay, 0)
    for (let i = 0; i < 4; i++) {
      act(s, '取杯', 0)
      act(s, '标签机', 0)
      Object.assign(s.hands[0], {
        tea: 300,
        fruit: true,
        ice: true,
        hits: 4,
        lid: true,
        until: s.time + 2,
      })
      act(s, bay, 0)
    }
  }
  tick(s, 6.1)
  return s
}
