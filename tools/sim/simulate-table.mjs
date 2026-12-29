import { syrupExpired } from '../../src/syrup.js'
import assert from 'node:assert/strict'
import { visit, localShift } from './simulate-neighborhood.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { latteMorning } from './simulate-regular.mjs'
import { resetStations } from '../../src/simulate-prep.js'
import { recipe } from '../../src/drinks.js'
import { shake } from './simulate-foam.mjs'

export function serveBags(s, after = () => {}) {
  const use = (id, h = 0) => act(s, id, h)
  use('奶架')
  if (!s.leaves.packets) {
    if (s.leaves.eta == null) use('订茶')
    if (s.leaves.eta > 0) tick(s, s.leaves.eta)
    use('收茶')
    use('茶包')
  }
  if (!s.dairy.shelf.length) {
    use('订奶')
    tick(s, 24)
  }
  latteMorning(s)
  if (!s.syrup.left || syrupExpired(s)) {
    use('糖瓶架')
    use('糖泵')
    use('糖瓶架')
  }
  use('接单开关')
  use('接单开关')
  assert.equal(
    s.book.queue.reduce((n, o) => n + o.qty, 0),
    8,
    JSON.stringify(s.book.queue.map((o) => [o.guest, o.event, o.qty])),
  )
  for (let bag = 1; bag <= 2; bag++) {
    const o = s.book.queue[0]
    tick(s, Math.max(0.5, o.pickupAt - s.time - 12))
    use('打包袋', 1)
    use('甲位', 1)
    for (let i = 0; i < 4; i++) {
      use('取杯')
      use('标签机')
      const c = s.hands[0],
        r = recipe(c.label)
      use(1)
      use('茶阀')
      tick(s, r.tea / 80 + 0.01)
      use(1)
      if (r.milk) use('鲜奶')
      for (let j = 0; j < c.label.sugar; j++) use('糖泵')
      if (c.label.ice) use('加冰')
      use('封杯')
      if (r.milk || r.foam) shake(s)
      const msg = use('甲位')
      assert.equal(s.hands[0], null, msg)
    }
    tick(s, Math.max(0, o.pickupAt - s.time) + 3.1)
    assert.equal(s.served, bag * 4, JSON.stringify(s.book.reviews[0]))
    s = restore(JSON.parse(JSON.stringify(s)))
    after(s, bag)
  }
  resetStations(s)
  const msg = use('打烊')
  assert.equal(s.phase, 'closed', msg)
  return s
}
export function tableMorning() {
  let s = visit()
  act(s, '次日', 0)
  act(s, '街坊作证', 0)
  s = serveBags(s)
  assert.ok(s.calls.plaque.served)
  act(s, '次日', 0)
  s = localShift(s)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  act(s, '下架foam', 0)
  s = serveBags(s)
  act(s, '次日', 0)
  return s
}
