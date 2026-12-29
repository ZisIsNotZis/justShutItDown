import { clearOldMelons } from '../../src/simulate-prep.js'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { menu } from '../../src/drinks.js'
import { heatWater, resetStations } from '../../src/simulate-prep.js'
import { reservations } from '../../src/orders.js'
export function lid(s) {
  act(s, '加冰', 0)
  act(s, '封杯', 0)
}
export function shake(s, n = 4) {
  for (let i = 0; i < n; i++) {
    tick(s, 0.23)
    act(s, '摇匀', 0)
  }
}
export function earnClass(hire, conserve = true, beforeBooking = false) {
  let s = fresh()
  for (const key of Object.keys(menu))
    if (key !== 'foam') act(s, '下架' + key, 0)
  for (const qty of [1, 1, 2, 4]) {
    const use = (id) => act(s, id, 0)
    use('接单开关')
    while (!s.book.queue.length && s.time < 500)
      tick(s, Math.max(0.1, s.book.next - s.time))
    use('接单开关')
    const o = s.book.queue[0]
    assert.equal(o.guest, '一中小周')
    assert.equal(o.qty, qty)
    if (qty === 4 && beforeBooking) return s
    if (qty === 4 && hire) {
      assert.equal(s.money, 25.16)
      use('请店员')
      use('店员装袋')
    }
    serveFoam(s, o, hire, conserve)
    assert.equal(s.served, qty, JSON.stringify(s.bays))
    assert.equal(s.ledger.flows.售茶, 600 * qty)
    resetStations(s)
    const result = use('打烊')
    assert.equal(s.phase, 'closed', result)
    s = restore(JSON.parse(JSON.stringify(s)))
    act(s, '次日', 0)
  }
  clearOldMelons(s)
  assert.equal(reservations(s)[0].flavours[0].drink, 'foam')

  return s
}

export function serveFoam(s, o, hire = false, conserve = false) {
  const qty = o.qty
  const use = (id) => act(s, id, 0)
  heatWater(s, conserve && qty < 4 ? 1 : 3)
  if (conserve) use('补水开关')
  use(qty === 4 ? '茶包' : '小茶包')
  use('泡茶')
  if (!s.ice.bin) {
    use('制冰机')
    use('加冰')
  }
  tick(s, 8)
  use('泡茶')
  for (let j = 0; j < qty; j++) {
    use('取杯')
    use('标签机')
    use(1)
    use('茶阀')
    tick(s, 4.125)
    use('茶阀')
    use(1)
    use('糖泵')
    if (qty === 4) use(8 + j)
    else {
      lid(s)
      shake(s)
      use('出餐')
    }
  }
  if (qty === 4) {
    if (!hire) {
      tick(s, o.pickupAt - 12 - s.time)
      act(s, '打包袋', 1)
      act(s, '甲位', 1)
      for (let i = 8; i <= 11; i++) {
        use(i)
        lid(s)
        shake(s)
        use('甲位')
      }
    } else assert.equal(s.staff.packed, undefined)
    tick(s, 60)
    if (hire) assert.equal(s.staff.packed, 4)
    assert.equal(s.ledger.flows.打包袋, -25)
  }
}
