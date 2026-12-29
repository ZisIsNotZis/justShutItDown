import { examples } from './pearl-lesson-fixture.mjs'
import { act, tick } from '../src/shop.js'
export function shortPearls(double = true, partial = false, omit = []) {
  const s = examples(double)
  const o = s.book.queue[1]
  o.pickupAt = 70
  const use = (id, h = 0) => act(s, id, h)
  use('珍珠锅', 1)
  if (double) use('珍珠锅', 1)
  use('店员奶糖', 1)
  use(3, 1)
  use('取餐复秤')
  use('店员装袋')
  use('取餐复秤', 1)
  use('打包袋')
  use('甲位')
  use(9)
  if (partial) use('珍珠锅')
  if (partial === 2) use('珍珠锅')
  for (const id of ['鲜奶', '糖泵', '加冰', '封杯', '甲位'])
    if (!omit.includes(id)) use(id)
  return s
}

// Complete the other positions with pre-portioned test cups. Only the
// employee's repair, second weighing and handoff are under test here.
export function fullPocket(omit = [], scoops = 0) {
  const s = shortPearls(true, scoops, omit)
  const use = (id) => act(s, id, 0)
  for (const [n, fill] of [
    [1, { tea: 380 }],
    [2, { tea: 300, fruit: true, hits: 4, ice: true }],
  ]) {
    use('取杯')
    use('选签2/' + n)
    Object.assign(s.hands[0], fill, { lid: true, until: 160 })
    use('甲位')
  }
  use(3)
  if (omit.includes('鲜奶')) {
    for (const id of ['鲜奶', '糖泵', '糖泵', '封杯']) use(id)
    for (let i = 0; i < 4; i++) {
      tick(s, 0.4)
      use('摇匀')
    }
    tick(s, 0.4)
    use('取餐复秤')
  } else
    Object.assign(s.hands[0], { lid: true, milk: 130, sugar: 2, shakes: 4 })
  use('甲位')
  return s
}
