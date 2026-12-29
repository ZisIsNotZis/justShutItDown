import { recipe, boilSeconds, restTime } from '../../src/drinks.js'
import { latteMorning } from './simulate-regular.mjs'
import { prepDemand, prepReport } from '../../src/prep-screen.js'
import {
  prepareFive,
  finishPearls,
  heatWater,
  resetStations,
} from '../../src/simulate-prep.js'
import { fresh, act, restore, tick } from '../../src/shop.js'
import assert from 'node:assert/strict'

export function warmMorning(
  stopAtBooking = true,
  pearl = false,
  latte = false,
) {
  const hot = latte
    ? pearl
      ? 'warmBoba'
      : 'warmLatte'
    : pearl
      ? 'hotPearl'
      : 'warm'
  return warmHistory(hot, stopAtBooking)
}

export function warmHistory(hot, stopAtBooking = true, {closeFourth=false, overlap=false} = {}) {
  let s = fresh()
  const base = recipe({ drink: hot })
  const latte = !!base.milk
  const pearl = !!base.pearls
  const boba = latte && pearl
  s.book.locals = latte ? 3 : 2
  if (boba) Object.assign(s.book, { seed: 91, locals: 4 })
  const use = (id) => act(s, id, 0)
  use('下架melon')
  use('上架' + hot)
  for (const count of [1, 1, 2, 4]) {
    if (latte && count === 4)
      for (const id of ['收奶', '奶架', '收奶', '奶架']) use(id)
    heatWater(s)
    const jasmine = !base.black || count === 4
    if (base.black) {
      use('红茶包')
      use('泡红茶')
    }
    if (jasmine) {
      use(base.black || (boba && count < 4) ? '小茶包' : '茶包')
      use('泡茶')
    }
    if (!s.ice.bin) {
      use('制冰机')
      use('加冰')
    }
    const besideRed = overlap && base.black && pearl && count === 4
    const startPot = () => {
      if (!!s.halfPot !== (count === 1)) use('珍珠份量')
      use('珍珠锅')
      for (let i = 0; i < 3; i++) {
        tick(s, 0.25)
        use('珍珠锅')
      }
      assert.equal(s.kitchen.pot.stirs, 3)
      return s.time
    }
    let stirredAt
    if (besideRed) {
      heatWater(s,2)
      stirredAt = startPot()
    }
    if (jasmine) {
      tick(s, besideRed ? s.blackPot.ready - 4 - s.time : 8)
      use('泡茶')
    }
    if (base.black) {
      tick(s, s.blackPot.ready - s.time)
      use('泡红茶')
    }
    if (pearl) {
      if (!besideRed) stirredAt = startPot()
      // Same delay after the last stir in both schedules.
      tick(s, stirredAt + boilSeconds + restTime - s.time)
      finishPearls(s)
      assert.equal(s.kitchen.pot.stage, 'ready')
    }
    if (latte) {
      if (count === 2) use(boba ? '订小奶' : '订奶')
      assert.match(use('鲜奶'), /开一/)
    }
    use('接单开关')
    tick(s, count === 4 ? 2 : 27)
    use('接单开关')
    const o = s.book.queue[0]
    assert.equal(o?.guest, latte && !boba ? '跑团老秦' : '楼上会计')
    assert.equal(o.qty, count)
    if (count === 4) {
      assert.equal(o.event, '空调之争')
      assert.match(o.note, /空调遥控器/)
      if (stopAtBooking) return s
      act(s, '打包袋', 1)
      act(s, '甲位', 1)
    }
    for (let i = 0; i < count; i++) {
      use('取杯')
      use('标签机')
      const iced = count === 4 && i < 2
      assert.equal(s.hands[0]?.label?.drink, iced ? 'jasmine' : hot)
      if (!iced && base.lemon) use('柠檬片')
      if (!iced && pearl) {
        use('珍珠锅')
        use('珍珠锅')
      }
      if (!iced && latte) {
        use('鲜奶')
        for (let k = 0; k < s.hands[0].label.sugar; k++) use('糖泵')
      }
      const r = recipe(s.hands[0].label)
      if (r.black) use('接红茶')
      use(1)
      if (!r.black) {
        use('茶阀')
        tick(s, r.tea / 80)
        use('茶阀')
      }
      if (!iced) tick(s, r.heatSeconds ?? 5)
      use(1)
      if (iced) use('加冰')
      use('封杯')
      const result = use(count === 4 ? '甲位' : '出餐')
      assert.equal(s.hands[0], null, result)
    }
    if (count === 4) {
      s = restore(structuredClone(s))
      tick(s, o.pickupAt + 3.1 - s.time)
      assert.equal(
        s.ledger.flows.售茶,
        2 * (recipe(o.items[0]).price + recipe(o.items[2]).price),
      )
      assert.equal(s.book.people[o.guest].party.length, 3)
    }
    assert.equal(s.served, count)
    if (pearl) use('清锅')
    if (base.black) {
      use('洗红壶')
      use('倒掉')
      tick(s, 4)
    }
    resetStations(s)
    const end = use('打烊')
    assert.equal(s.phase, 'closed', end)
    if (count === 4 && closeFourth) return s
    use('次日')
  }
  return s
}
export function warmDozen(pearl = false, boba = false) {
  return openDozen(warmMorning(false, pearl, boba), pearl)
}
function finishBrew(s, basket) {
  const use = (id) => act(s, id, 0)
  if (basket) {
    use('收柠檬')
    use('洗瓜')
    tick(s, 2.5)
    use('洗瓜')
    use('柠檬架')
    assert.equal(s.citrusStock.place, 'rack')
  }
  tick(s, basket ? 5.5 : 8)
  use('泡茶')
}
export function openDozen(s, pearl = false, basket = false) {
  const use = (id) => act(s, id, 0)
  const red = !!prepDemand(s).black
  if (red) use('红茶包')
  if (basket) use('收柠檬')
  if (pearl) use('订干珠')
  for (const id of ['奶架', '订奶', ...(red ? [] : ['订茶']), '烧水机']) use(id)
  tick(s, 24)
  if (pearl) {
    use('收干珠')
    use('干珠架')
    assert.equal(s.dry.count, 4)
  }
  for (const id of [
    ...(red ? ['红茶包', '红茶包', '泡红茶'] : ['收茶','茶包','收茶']),
    '收奶',
    '奶架',
    '收奶',
    '奶架',
    '制冰机',
    '加冰',
    '茶包',
    '泡茶',
  ])
    use(id)
  finishBrew(s, basket)
  if (red) {
    tick(s, 4)
    use('泡红茶')
    assert.equal(s.blackPot?.ml,1000)
  }
  assert.equal(s.tea, 3000)
  use('接单开关')
  use('接单开关')
  tick(s, 3)
  assert.equal(s.book.queue[0].qty, 12)
  return s
}

// Continue the preceding browser pickup. The two intervening
// shifts open and immediately pause intake to isolate the reservation.
export function warmAccounts(saved) {
  let s = restore(structuredClone(saved))
  const use = (id) => act(s, id, 0)
  assert.ok([5, 8].includes(s.day))
  const due = s.book.people.楼上会计.back
  assert.equal(due, s.day + 3)
  assert.equal(s.served, 12)
  if (s.phase === 'closed') use('次日')
  else use('清锅')
  while (s.day < due) {
    if (s.phase === 'prep') {
      use('接单开关')
      use('接单开关')
    }
    resetStations(s)
    const result = use('打烊')
    assert.equal(s.phase, 'closed', result)
    use('次日')
    s = restore(structuredClone(s))
  }
  if (!s.prepPage) use('装备料屏')
  else use('看备料')
  const plan = prepDemand(s)
  assert.equal(plan.cups, 12)
  const boba = s.book.people.楼上会计.drink === 'warmBoba'
  const lemon = s.book.people.楼上会计.drink === 'warmLemon'
  assert.equal(plan.tea, lemon ? 3200 : boba ? 2360 : 3040)
  assert.equal(plan.pearls, lemon ? 4 : 12)
  assert.equal(plan.milk, boba ? 1560 : 1040)
  assert.equal(prepReport(s).batch.water, lemon ? 6 : boba ? 7 : 8)
  use('订奶')
  use(lemon ? '收柠檬' : '订干珠')
  use('烧水机')
  tick(s, 24)
  for (const id of [
    '收奶',
    '奶架',
    '收奶',
    '奶架',
    ...(lemon ? [] : ['收干珠', '干珠架']),
    '制冰机',
    '加冰',
    '茶包',
    '泡茶',
  ])
    use(id)
  finishBrew(s, lemon)
  assert.equal(s.tea, 3000)
  if (!lemon) assert.equal(s.dry.count, 4)
  assert.equal(s.dairy.shelf.length, 2)
  use('接单开关')
  use('接单开关')
  tick(s, 3)
  assert.equal(s.book.queue[0]?.event, '对账日')
  return s
}

export function warmRun() {
  const s = warmMorning(false, false, true)
  const use = (id) => act(s, id, 0)
  const p = s.book.people.跑团老秦
  assert.equal(p.reservedFrom, 4)
  assert.equal(p.back, 5)
  use('上架melon')
  use('订茶')
  heatWater(s)
  prepareFive(s)
  for (const id of ['收茶', '茶包', '收茶', '茶包', '泡茶', '制冰机', '加冰'])
    use(id)
  tick(s, 8)
  use('泡茶')
  use('鲜奶')
  use('接单开关')
  use('接单开关')
  tick(s, 3)
  return s
}

export function nextRun(saved) {
  const s = restore(structuredClone(saved))
  const use = (id) => act(s, id, 0)
  assert.equal(s.book.people.跑团老秦.event, '晨跑集合')
  resetStations(s)
  const close = use('打烊')
  assert.equal(s.phase, 'closed', close)
  use('次日')
  use('下架melon')
  use('订奶')
  use('烧水机')
  tick(s, 24)
  latteMorning(s)
  const plan = prepDemand(s)
  assert.equal(plan.cups, 16)
  assert.equal(plan.milk, 1560)
  assert.equal(plan.tea, 4240)
  use('接单开关')
  use('接单开关')
  tick(s, 3)
  assert.equal(s.book.queue[0]?.event, '晨跑集合')
  return s
}
