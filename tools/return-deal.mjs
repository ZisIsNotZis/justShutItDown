import { act, fresh, tick } from '../src/shop.js'
import { clearOldMelons } from '../src/simulate-prep.js'
export function returnMorning() {
  const s = fresh()
  s.book.locals = 3
  for (const id of [
    '下架melon',
    '下架latte',
    '推荐latte',
    '推荐latte',
    '推荐latte',
    '让价latte>pink',
    '接单开关',
  ])
    act(s, id, 0)
  tick(s, 27)
  for (const id of ['接单开关', '取杯', '标签机']) act(s, id, 0)
  // Isolate the commercial cycle. Physical preparation has its own replays.
  Object.assign(s.hands[0], {
    tea: 150,
    lid: true,
    ice: true,
    milk: 130,
    sugar: 1,
    fruit: true,
    hits: 4,
    shakes: 4,
  })
  act(s, '出餐', 0)
  if (s.ledger.flows.售茶 !== 1000) throw Error('老秦首杯未到账')
  clearOldMelons(s)
  const result = act(s, '打烊', 0)
  if (s.phase !== 'closed') throw Error(result)
  act(s, '次日', 0)
  return s
}
