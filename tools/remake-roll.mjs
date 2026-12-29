import { fresh, act, tick } from '../src/shop.js'
export function remakeRoll(rush) {
  const s = fresh()
  s.book.visits = 3
  s.book.contracts = 2
  if (rush) act(s, '急单先印', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 3.1)
  s.hands[0] = {
    fruit: true,
    hits: 4,
    lid: true,
    tea: 300,
    ice: false,
    until: 250,
  }
  act(s, '标签机', 0)
  act(s, '出餐', 0)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  return s
}
