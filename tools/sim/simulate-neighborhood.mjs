import { strawStock } from '../../src/straws.js'
import assert from 'node:assert/strict'
import { career } from './simulate-career.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { menu, recipe } from '../../src/drinks.js'
import { latteMorning } from './simulate-regular.mjs'
import { shake } from './simulate-foam.mjs'
import { resetStations } from '../../src/simulate-prep.js'
export function afterFinale() {
  const { s } = career()
  act(s, '次日', 0)
  return s
}
export function localShift(s) {
  const use = (id, h = 0) => act(s, id, h)
  for (const k of Object.keys(menu))
    if (!['foam', 'jasmine', 'latte'].includes(k)) use('下架' + k)
  use('奶架')
  if (!s.leaves.packets) {
    use('收茶')
    use('茶包')
  }
  if (!s.dairy.shelf.length) {
    use('订奶')
    tick(s, 24)
  }
  latteMorning(s)
  while (s.served < 5) {
    use('接单开关')
    while (!s.book.queue.length && s.time < 600)
      tick(s, Math.max(0.01, s.book.next - s.time))
    const o = s.book.queue[0]
    assert.ok(o, '断单')
    use('接单开关')
    tick(s, 1)
    const rider = o.riderAt != null
    if (rider) {
      use('打包袋', 1)
      use('甲位', 1)
    }
    const before = s.served
    for (let j = 0; j < o.qty; j++) {
      use('取杯')
      use('标签机')
      const c = s.hands[0]
      const r = recipe(c.label)
      use(1)
      use('茶阀')
      tick(s, r.tea / 80 + 0.01)
      use(1)
      if (r.milk) use('鲜奶')
      for (let n = 0; n < c.label.sugar; n++) use('糖泵')
      if (c.label.ice) use('加冰')
      use('封杯')
      if (r.milk || r.foam) shake(s)
      const result = use(rider ? '甲位' : '出餐')
      assert.equal(s.hands[0], null, result)
    }
    if (rider) {
      for (let i = 0; i < o.straws; i++) {
        if (!strawStock(s, '甲位')) use('甲位吸管')
        use('甲位吸管')
      }
      use('甲位封袋')
    }
    if (rider) tick(s, Math.max(0, o.riderAt - s.time) + 3.1)
    assert.equal(s.served, before + o.qty)
    s = restore(JSON.parse(JSON.stringify(s)))
  }
  resetStations(s)
  return s
}
export function visit() {
  let s = afterFinale()
  for (let i = 0; i < 2; i++) {
    s = localShift(s)
    const quote = act(s, '打烊', 0)
    assert.equal(s.phase, 'closed', quote)
    if (!i) act(s, '次日', 0)
  }
  return s
}
