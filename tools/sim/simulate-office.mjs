import { clearOldMelons } from '../../src/simulate-prep.js'
import { fresh, act, tick } from '../../src/shop.js'
export function open(s) {
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 17)
}
export function serve(s) {
  s.hands[0] = { tea: 300, ice: true, lid: true, fruit: true, hits: 4 }
  act(s, '标签机', 0)
  act(s, '出餐', 0)
}
export function next(s) {
  clearOldMelons(s)
  if (!s.supply.stock && s.supply.eta === null) act(s, '订瓜', 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  if (!s.supply.stock && s.supply.eta === 0) {
    act(s, '收货', 0)
    act(s, '取瓜', 0)
  }
}
export function earned(days = 5) {
  const s = fresh()
  for (const n of [1, 1, 1, 5, 30].slice(0, days)) {
    open(s)
    for (let i = 0; i < n; i++) serve(s)
    if (s.book.queue.length)
      throw Error(JSON.stringify(s.book.queue[0]).slice(0, 400))
    next(s)
  }
  return s
}
