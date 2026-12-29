import { barShop } from '../bar-fixture.mjs'
import { runFestival } from './simulate-festival.mjs'
import { act } from '../../src/shop.js'
import { doseEnd } from '../../src/counter-dose.js'
import assert from 'node:assert/strict'
function run(tail) {
  const s = barShop()
  act(s, '读签头', 0)
  const orders = []
  const { end } = runFestival(s, true, 1, false, 'manual', {
    physical: true,
    reader: true,
    giveWay: [],
    drain: true,
    finishCrew: true,
    pipeline: true,
    teach: true,
    help: true,
    afterBatch(s, { use, wait }) {
      assert.equal(s.kitchen.milk, 260)
      if (!tail) return
      assert.equal(s.kitchen.pot.left, 1)
      use('下架jasmine')
      if (tail === 'scoop') use('共珠boba', 1)
      else use('下架boba')
      use('共奶latte', 1)
      use('共奶latte', 1)
      assert.equal(s.book.milkLimit, 2)
      use('接单开关')
      while (s.served < 102 && s.time < 1600) {
        if (!s.book.queue.length) {
          wait(0.5)
          continue
        }
        const order = s.book.queue[0]
        orders.push(order.drink)
        if (order.ice && !s.ice.bin) {
          use('制冰机')
          use('加冰')
        }
        use('取杯')
        use('标签机')
        const layer = order.drink === 'snow'
        if (layer) use('取杯', 1)
        use(1, layer ? 1 : 0)
        use('茶阀')
        wait(220 / 80 - 0.14)
        use('茶阀')
        if (!layer) use(1)
        use('单杯奶糖')
        const c = s.hands[0]
        if (c.dose) wait(doseEnd(c.nextDose ?? c.dose) - s.time)
        if (order.drink === 'boba') use('珍珠锅')
        if (order.ice) use('加冰')
        if (layer) {
          use(1, 1)
          for (let i = 0; i < 22; i++) {
            wait(0.1)
            act(s, '分茶手中', 1)
          }
          use(2, 1)
        }
        use('封杯')
        if (order.drink !== 'snow')
          for (let i = 0; i < 4; i++) {
            wait(0.23)
            act(s, '摇匀', 0)
          }
        const result = use('出餐')
        assert.ok(!s.hands[0], result + JSON.stringify(s.hands[0]))
      }
      use('接单开关')
      assert.equal(s.book.milkLimit, 0)
      assert.deepEqual(
        orders,
        tail === 'scoop' ? ['boba', 'snow'] : ['snow', 'latte'],
      )
    },
  })

  const d = s.history[0]
  assert.equal(d.errors + d.missed, 0)
  assert.equal(d.cups, tail ? 102 : 100)
  assert.equal(d.wasteMilk, tail ? 0 : 260)
  return {
    end,
    close: s.time,
    cups: d.cups,
    net: d.net,
    pearls: d.wastePearls,
    milk: d.wasteMilk,
    tea: d.wasteTea,
    orders,
  }
}
const base = run(false),
  tail = run(true)
assert.equal(base.end, tail.end)
const scoop = run('scoop')
assert.equal(scoop.pearls, 0)
assert.equal(scoop.end, base.end)
console.log({ base, tail, scoop })
