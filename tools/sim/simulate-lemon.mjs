import assert from 'node:assert/strict'
import { openingShop, act, tick, restore } from '../../src/shop.js'
import { washSeconds, chopInterval } from '../../src/melon.js'
import { tapRate } from '../../src/brew.js'
import { menu } from '../../src/drinks.js'
import {
  prepareFive,
  heatWater,
  resetStations,
  clearOldMelons,
} from '../../src/simulate-prep.js'
import { shake } from './simulate-foam.mjs'
import { reservations } from '../../src/orders.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
export function earnLemon(
  stop = 4,
  seed = 1,
  drink = 'lemon',
  smallLimit = 0,
  initial,
  fullPot = false,
) {
  const r = menu[drink]
  let s = initial ?? openingShop(seed)
  const firstDay = s.day
  const use = (id) => act(s, id, 0)
  if (initial) {
    for (const key of Object.keys(menu))
      use((key === drink ? '上架' : '下架') + key)
    use('收茶')
    use('茶包')
  } else
    for (const id of [
      '收茶',
      '茶包',
      '收货',
      '取瓜',
      '下架melon',
      '下架foam',
      '上架' + drink,
    ])
      use(id)
  for (const qty of [1, 1, 2, 4]) {
    clearOldMelons(s)
    use('接单开关')
    while (!s.book.queue.length && s.time < 450)
      tick(s, Math.max(0.1, s.book.next - s.time))
    use('接单开关')
    const [o] = s.book.queue
    assert.deepEqual([o?.guest, o?.drink, o?.qty], ['楼上会计', drink, qty])
    if (r.fruit && qty <= smallLimit) {
      use('订小瓜')
      tick(s, s.supply.mini.eta)
      use('取小瓜')
      use('洗瓜')
      tick(s, washSeconds)
      use('洗瓜')
      use('切瓜')
      for (let i = 0; i < 4; i++) {
        tick(s, chopInterval)
        use('切瓜')
      }
      assert.equal(s.melon, 2)
    } else if (r.fruit) prepareFive(s)
    const litres = (fullPot && qty === stop) || qty * r.tea > 1000 ? 3 : 1
    heatWater(s, litres)
    use('补水开关')
    use(litres === 3 ? '茶包' : '小茶包')
    use('泡茶')
    if (!s.ice.bin) {
      use('制冰机')
      use('加冰')
    }
    tick(s, 8)
    use('泡茶')
    assert.ok(s.tea >= qty * r.tea)
    if (qty === stop) return s
    for (let i = 0; i < qty; i++) {
      for (const id of [
        '取杯',
        '标签机',
        '柠檬片',
        '加冰',
        '暴锤',
        '暴锤',
        '捶皮',
        '捶皮',
        ...(r.fruit ? ['加瓜', ...Array(4).fill('暴锤')] : []),
        1,
        '茶阀',
      ]) {
        use(id)
        tick(s, 0.25)
      }
      tick(s, r.tea / tapRate(s) - 0.25)
      if (s.open) use('茶阀')
      use(1)
      use('糖泵')
      if (qty === 4) use(8 + i)
      else {
        use('封杯')
        shake(s)
        const msg = use('出餐')
        assert.equal(s.served, i + 1, msg)
      }
    }
    if (qty === 4) {
      act(s, '打包袋', 1)
      act(s, '甲位', 1)
      for (let i = 8; i < 12; i++) {
        use(i)
        use('封杯')
        shake(s)
        use('甲位')
      }
      tick(s, 25)
    }
    assert.equal(s.served, qty)
    assert.equal(s.ledger.flows.售茶, r.price * qty)
    assert.equal(s.book.people.楼上会计.streak, s.day - firstDay + 1)
    resetStations(s)
    const msg = use('打烊')
    assert.equal(s.phase, 'closed', msg)
    s = reload(s)
    use('次日')
    s = reload(s)
  }
  assert.equal(reservations(s)[0].flavours.length, 3)
  return s
}

// A real fourth-day order, with equipment capital supplied for comparison.
// Pad visits use the same action interval as earnLemon, without walking.
export function lemonRow(drink = 'lemon') {
  const s = earnLemon(4, 1, drink)
  s.money += 150
  act(s, '五杯锤', 0)
  for (let i = 3; i <= 6; i++) {
    for (const id of [
      '取杯',
      '标签机',
      '柠檬片',
      '加冰',
      ...(menu[drink].fruit ? ['加瓜'] : []),
      i,
    ]) {
      act(s, id, 0)
      tick(s, 0.25)
    }
    assert.equal(s.slots[i].label.n, i - 2)
  }
  return s
}

export function finishLemonRow(s, machine = true) {
  const start = s.time
  const drink = s.book.queue[0].drink
  const r = menu[drink]
  const use = (id, h = 0) => {
    const result = act(s, id, h)
    tick(s, 0.25)
    return result
  }
  if (machine) use('五杯锤')
  for (let i = 3; i <= 6; i++) {
    if (machine) {
      for (let n = 0; n < 100 && s.press.index <= i; n++) {
        if (s.press.stage === 'idle' || s.press.stage === 'home') break
        tick(s, 0.05)
      }
    }
    use(i)
    if (!machine) {
      use('暴锤')
      use('暴锤')
      use('捶皮')
      use('捶皮')
      if (r.fruit) for (let j = 0; j < 4; j++) use('暴锤')
    }
    assert.equal(s.hands[0]?.hits, r.fruit ? 8 : 4)
    use(1)
    use('茶阀')
    tick(s, r.tea / tapRate(s) - 0.25)
    if (s.open) use('茶阀')
    use(1)
    use('糖泵')
    use(i + 5)
  }
  const prepared = s.time - start
  use('打包袋', 1)
  use('甲位', 1)
  for (let i = 8; i < 12; i++) {
    use(i)
    use('封杯')
    shake(s)
    use('甲位')
  }
  for (let i = 0; i < 250 && s.served < 4; i++) tick(s, 0.1)
  assert.equal(s.served, 4)
  assert.equal(s.ledger.flows.售茶, r.price * 4)
  return { prepared, delivered: s.time - start }
}
