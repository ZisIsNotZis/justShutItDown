import { availableCups } from '../../src/cup-stock.js'
import { syrupExpired } from '../../src/syrup.js'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { earnClass, shake } from './simulate-foam.mjs'
import { heatWater, finishPearls, resetStations } from '../../src/simulate-prep.js'
import { recipe } from '../../src/drinks.js'
export const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
export function startShift(s) {
  for (let i = 0; i < 2; i++) act(s, '接单开关', 0)
  tick(s, 5)
}
function makeParty(s, delay = 0, small = false) {
  const use = (id, h = 0) => {
    if (id === '取杯' && !availableCups(s)) tick(s, s.looseCups.eta)
    return act(s, id, h)
  }
  const sports = s.day === 6
  use('奶架')
  use('订奶')
  if (sports && !s.prepper?.dryDuty) use('订干珠')
  startShift(s)
  const order = s.book.queue[0]
  assert.equal(order.qty, sports ? 24 : 12)
  let pots = 0
  for (let n = 1; n <= order.qty; n++) {
    const line = order.items[n - 1],
      r = recipe(line)
    if (r.pearls && !s.kitchen.pot.left) {
      if (pots) use('清锅')
      if (!s.dry.count && !s.prepper?.dryDuty) {
        use('收干珠')
        use('干珠架')
        if (pots < 4) use('订干珠')
      }
      heatWater(s, 2)
      use('珍珠锅')
      for (let i = 0; i < 3; i++) {
        tick(s, 0.25)
        use('珍珠锅')
      }
      tick(s, 18)
      finishPearls(s)
      assert.equal(s.kitchen.pot.left, 6, '锅 ' + (pots + 1))
      pots++
    }
    // Four 200 ml floats use the last 800 ml in the class order's first brew.
    const tea = r.layered ? 200 : r.tea
    if (s.tea < tea) {
      if (s.leaves.spent) {
        use('取茶渣')
        use('倒掉')
        use('清洗站')
        tick(s, 2)
      }
      const litres = small && n > 1 ? 2 : 3
      heatWater(s, litres)
      if (litres === 2) {
        use('小茶包')
        use('小茶包')
      } else use('茶包')
      use('泡茶')
      tick(s, 8)
      use('泡茶')
      assert.equal(s.tea, litres * 1000)
    }
    if (r.milk && !s.kitchen.milk) {
      use('收奶')
      use('奶架')
      if (!s.dairy.dock.length && sports && n < 19) use('订奶')
      use('鲜奶')
    }
    if (!s.syrup.left || syrupExpired(s)) {
      use('糖瓶架')
      use('糖泵')
      use('糖瓶架')
    }
    if (!sports && n === 1) tick(s, order.pickupAt - 22 - s.time + delay)
    if (n % 4 === 1) {
      use('打包袋', 1)
      use('甲位', 1)
    }
    use('取杯')
    use('标签机')
    const c = s.hands[0]
    assert.equal(c.label.n, n)
    const base = () => {
      for (let i = 0; i < r.pearls; i++) use('珍珠锅')
      if (r.milk) use('鲜奶')
      for (let i = 0; i < c.label.sugar; i++) use('糖泵')
      use('制冰机')
    }
    if (r.layered) {
      base()
      use(8)
      use('取杯')
    }
    use(1)
    use('茶阀')
    tick(s, tea / 80)
    use('茶阀')
    use(1)
    if (r.layered) {
      for (let i = 0; i < 20; i++) {
        tick(s, 0.1)
        act(s, '分茶8', 0, 0.1)
      }
      use('倒掉')
      use('清洗站')
      use(8)
    } else base()
    use('封杯')
    if (!r.layered) shake(s)
    const msg = use('甲位')
    assert.equal(s.hands[0], null, msg)
    if (n % 4 === 0) {
      tick(s, Math.max(0, order.pickupAt - s.time) + 3.01)
      assert.equal(s.served, n, JSON.stringify(s.bays.甲位))
    }
    if (n === 15) s = reload(s)
  }
  assert.equal(pots, sports ? 6 : 1)
  return s
}
export function classOrder(delay = 0, s = earnClass(false)) {
  act(s, '上架boba', 0)
  act(s, '上架snow', 0)
  return makeParty(s, delay)
}
export function sportsMorning() {
  const s = classOrder()
  act(s, '清锅', 0)
  resetStations(s)
  const message = act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', message)
  act(s, '次日', 0)
  return reload(s)
}
export function runSports(small = true, s = sportsMorning()) {
  return makeParty(s, 0, small)
}
