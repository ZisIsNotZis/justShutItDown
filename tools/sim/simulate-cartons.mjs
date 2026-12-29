import { act, tick, fresh, restore } from '../../src/shop.js'
import { menu } from '../../src/drinks.js'
import { cartonVolume, smallMilkPrice, milkPrice } from '../../src/milk-stock.js'
import { resetStations } from '../../src/simulate-prep.js'
import { latteMorning, makeLatte } from './simulate-regular.mjs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

// Counterfactual from the same empty cabinet. Use the same menu, close
// after the whole order crossing quota, and never buy just to fill space.
export function replayMilk(target, small, seed) {
  let s = fresh()
  if (seed != null) s.book.seed = seed
  s.dairy.shelf = []
  const use = (id, h = 0) => act(s, id, h)
  for (const k of Object.keys(menu)) if (k !== 'latte') use('下架' + k)
  const days = []
  function restock() {
    if (s.dairy.shelf.length) return
    use(small ? '订小奶' : '订奶')
    tick(s, 24)
    for (const h of [0, 1]) {
      use('收奶', h)
      assert.equal(!!s.hands[h]?.small, small)
      assert.match(use('奶架', h), /鲜奶入柜/)
    }
  }
  for (let i = 0; i < 3; i++) {
    restock()
    use('接单开关')
    const tickets = []
    while (s.served < target || s.book.queue.length) {
      while (!s.book.queue.length) {
        assert.ok(s.book.accepting && s.time < 1600)
        tick(s, Math.max(0.01, s.book.next - s.time))
      }
      const o = s.book.queue[0]
      if (
        s.book.accepting &&
        s.served + s.book.queue.reduce((n, q) => n + q.left, 0) >= target
      )
        use('接单开关')
      if (!s.served) latteMorning(s)
      tick(s, 0.5)
      tickets.push([
        o.guest,
        o.qty,
        o.sugar,
        o.ice,
        o.items?.map((c) => [c.drink, c.sugar, c.ice]),
      ])
      const count = o.left
      for (let j = 0; j < count; j++) {
        if (!s.kitchen.milk || s.kitchen.milkUntil <= s.time + 10) restock()
        if (s.teaDate <= s.time + 12 || s.tea < 220) {
          for (let k = 0; k < 32 && s.teaDate > s.time && s.tea >= 270; k++) {
            use('排茶')
            tick(s, 0.1)
          }
          use('取茶渣')
          use('倒掉')
          use('清洗站')
          tick(s, 2)
          latteMorning(s, 2)
        }
        if (s.kitchen.milkUntil <= s.time + 10) use('撤余奶')
        if (!s.kitchen.milk || s.kitchen.milkUntil <= s.time) {
          restock()
          use('鲜奶')
        }
        makeLatte(s)
        const result = use('出餐')
        assert.equal(s.hands[0], null, result)
      }
    }
    assert.ok(!s.book.accepting)
    resetStations(s)
    const msg = use('打烊')
    assert.equal(s.phase, 'closed', msg)
    const d = s.history[0]
    assert.equal(d.day, s.day)
    assert.equal(d.missed, 0)
    assert.equal(d.errors, 0)
    days.push({
      tickets,
      cups: s.served,
      paid: -d.flows.鲜奶进货 || 0,
      waste: d.wasteMilk,
      stock: s.dairy.shelf.reduce((sum, c) => sum + cartonVolume(c), 0),
      net: d.net,
    })
    if (i < 2) {
      use('次日')
      s = restore(JSON.parse(JSON.stringify(s)))
    }
  }
  const sum = (key) => days.reduce((total, d) => total + d[key], 0)
  const received =
    (sum('paid') / (100 * (small ? smallMilkPrice : milkPrice))) *
    2 *
    cartonVolume({ small })
  assert.equal(received, 130 * sum('cups') + sum('waste') + days.at(-1).stock)
  return {
    days,
    cups: sum('cups'),
    paid: sum('paid'),
    waste: sum('waste'),
    stock: days.at(-1).stock,
    net: sum('net'),
  }
}
export function compareCartons() {
  const outcome = { large: 0, small: 0, same: 0, changed: 0 }
  for (let seed = 0; seed < 32; seed++) {
    const a = replayMilk(6, false, seed),
      b = replayMilk(6, true, seed)
    const orders = (run) => JSON.stringify(run.days.map((day) => day.tickets))
    if (orders(a) !== orders(b)) outcome.changed++
    else if (a.net > b.net) outcome.large++
    else if (b.net > a.net) outcome.small++
    else outcome.same++
  }
  return outcome
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  for (const target of [1, 3, 6])
    for (const small of [false, true]) {
      const { days, ...result } = replayMilk(target, small, 4)
      console.log(
        target,
        small ? '小盒' : '大盒',
        result,
        days.map((d) => d.cups),
      )
    }
  console.log(compareCartons())
}
