import { fresh, act, tick } from '../src/shop.js'
export function meetingBags() {
  const s = fresh()
  s.book.visits = 3
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 2)
  act(s, '打包袋', 0)
  act(s, '甲位', 0)
  for (let n = 1; n <= 4; n++) {
    act(s, '取杯', 1)
    Object.assign(s.hands[1], {
      tea: 300,
      fruit: true,
      hits: 4,
      lid: true,
      ice: n !== 4,
      until: 240,
    })
    act(s, '标签机', 1)
    if (n < 4) act(s, '甲位', 1)
  }
  act(s, '取杯', 0)
  Object.assign(s.hands[0], {
    tea: 300,
    fruit: true,
    hits: 4,
    lid: true,
    ice: true,
    until: 240,
  })
  act(s, '标签机', 0)
  act(s, 12, 0)
  return s
}
