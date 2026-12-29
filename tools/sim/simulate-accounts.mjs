import { fresh, act, restore, tick } from '../../src/shop.js'
import { recipe, menu } from '../../src/drinks.js'
import { syrupExpired } from '../../src/syrup.js'
import {
  resetStations,
  heatWater,
  finishPearls,
  clearOldMelons,
} from '../../src/simulate-prep.js'
import { shake } from './simulate-foam.mjs'
import { prepDemand, prepReport } from '../../src/prep-screen.js'
import assert from 'node:assert/strict'

export function runAccounts({
  parallel = false,
  hold = false,
  preview = false,
  sellRemainder = false,
  tailSeed,
  beforeTail = false,
} = {}) {
  let s = fresh()
  const use = (id, h = 0) => act(s, id, h)
  const wait = (t) => tick(s, t)
  const reload = () => (s = restore(JSON.parse(JSON.stringify(s))))
  function make(line, number, bag) {
    const r = recipe(line)
    use('取杯')
    use('标签机')
    assert.equal(s.hands[0]?.label?.n, number)
    use(1)
    use('茶阀')
    wait(r.tea / 80)
    use('茶阀')
    use(1)
    for (let j = 0; j < r.pearls; j++) use('珍珠锅')
    if (r.milk) use('鲜奶')
    for (let j = 0; j < line.sugar; j++) {
      if (!s.syrup.left || syrupExpired(s)) {
        use('糖瓶架', 1)
        use('糖泵', 1)
        use('糖瓶架', 1)
      }
      use('糖泵')
    }
    if (line.ice) use('制冰机')
    use('封杯')
    if (r.milk) shake(s)
    const msg = use(bag ? '甲位' : '出餐')
    assert.equal(s.hands[0], null, msg)
  }
  for (const key of Object.keys(menu)) if (key !== 'jasmine') use('下架' + key)
  for (const qty of [1, 1, 2, 4, 12, 0, 0, 12]) {
    clearOldMelons(s)
    use('奶架')
    if (qty === 12) {
      use('上架latte')
      use('上架boba')
      if (preview && s.day === 8) return s
      if (s.day === 8) {
        use('装备料屏')
        assert.equal(prepReport(s).batch.water, 6)
      }
      assert.equal(prepDemand(s).cups, 12)
      use('订奶')
    }
    use('接单开关')
    if (qty) {
      while (!s.book.queue.length && s.time < 500)
        wait(Math.max(0.1, s.book.next - s.time))
    }
    use('接单开关')
    const o = s.book.queue[0]
    assert.equal(o?.qty ?? 0, qty)
    if (qty) assert.equal(o.guest, '楼上会计')
    function brew(litres) {
      if (s.leaves.spent) {
        use('取茶渣')
        use('倒掉')
        use('清洗站')
        wait(2)
      }
      heatWater(s, litres)
      for (let n = 0; n < litres; n++) use('小茶包')
      const msg = use('泡茶')
      wait(8)
      use('泡茶')
      assert.equal(s.tea, litres * 1000, msg)
    }
    if (qty) brew(qty < 4 ? 1 : 2)
    if (hold && qty === 12) use('补水开关')
    for (let i = 0; i < qty; i++) {
      const line = o.items?.[i] ?? o,
        r = recipe(line)
      if (qty === 12 && i === (parallel ? 4 : 8)) {
        heatWater(s, 2)
        use('珍珠锅')
        for (let j = 0; j < 3; j++) {
          wait(0.25)
          use('珍珠锅')
        }
      }
      if (r.pearls && !s.kitchen.pot.left) throw Error('没有珍珠')
      if (r.pearls && s.kitchen.pot.stage !== 'ready') {
        wait(Math.max(0, s.kitchen.pot.end + 6 - s.time))
        finishPearls(s)
        assert.equal(s.kitchen.pot.left, 6)
      }
      if (s.tea < r.tea) brew(2)
      if (r.milk && !s.kitchen.milk) {
        use('收奶')
        use('奶架')
        use('鲜奶')
        assert.equal(s.kitchen.milk, 780)
      }
      if (qty >= 4 && i % 4 === 0) {
        use('打包袋', 1)
        use('甲位', 1)
      }
      make(line, i + 1, qty >= 4)
      if (qty >= 4 && i % 4 === 3) {
        wait(Math.max(0, o.pickupAt - s.time) + 3.01)
        assert.equal(s.served, i + 1, JSON.stringify(s.bays))
        if (i === 7) reload()
      }
    }
    if (s.day === 8 && beforeTail) return s
    if (s.day === 8 && sellRemainder) {
      if (tailSeed != null) s.book.seed = tailSeed
      const end = s.time + 180
      use('下架jasmine')
      if (sellRemainder === 'scoop') {
        use('共珠boba', 1)
        use('共珠boba', 1)
      } else use('限售boba')
      if (sellRemainder === 'shared' || sellRemainder === 'scoop') {
        for (let i = 0; i < 3; i++) use('共奶latte', 1)
      } else {
        use('限售latte')
        use('限售latte')
      }
      use('接单开关')
      while (s.served < 15 && s.time < end) {
        if (!s.book.queue.length)
          wait(Math.min(end - s.time, s.book.next - s.time + 0.01))
        const order = s.book.queue[0]
        if (!order) continue
        wait(1)
        make(order, 1, false)
      }
      use('接单开关')
      use('上架jasmine')
    }
    if (qty === 12) use('清锅')
    resetStations(s)
    const msg = use('打烊')
    assert.equal(s.phase, 'closed', msg)
    if (s.day !== 8) {
      use('次日')
      reload()
    }
  }
  return s
}
