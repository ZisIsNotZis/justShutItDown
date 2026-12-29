import { syrupExpired } from '../../src/syrup.js'
import { menu } from '../../src/drinks.js'
import assert from 'node:assert/strict'
import { act, operate, tick, fresh, restore } from '../../src/shop.js'
import { heatWater, resetStations } from '../../src/simulate-prep.js'
import { reservations } from '../../src/orders.js'

export function latteMorning(s, litres = 3) {
  heatWater(s, litres)
  for (const carton of [...s.dairy.dock]) {
    act(s, '收奶', 0)
    assert.equal(s.hands[0]?.through, carton.through)
    assert.match(act(s, '奶架', 0), /鲜奶入柜/)
  }
  if (litres === 3) act(s, '茶包', 0)
  else for (let i = 0; i < litres; i++) act(s, '小茶包', 0)
  act(s, '泡茶', 0)
  if (!s.ice.bin) {
    act(s, '制冰机', 0)
    act(s, '加冰', 0)
  }
  tick(s, s.brew)
  act(s, '泡茶', 0)
  act(s, '鲜奶', 0)
}
export function makeLatte(s, timed = false) {
  const use = (id) => act(s, id, 0)
  use('取杯')
  use('标签机')
  const label = s.hands[0].label
  assert.equal(label.drink, 'latte')
  use(1)
  use('茶阀')
  tick(s, 2.75)
  use('茶阀')
  use(1)
  const finishDose = () => {
    for (let i = 0; i < 80 && s.hands[0].dose; i++) tick(s, 0.05)
    assert.ok(!s.hands[0].dose)
  }
  if (timed) operate(s, '鲜奶', 0)
  else use('鲜奶')
  for (let i = 0; i < label.sugar; i++) {
    if (!s.syrup.left || syrupExpired(s)) {
      if (timed) finishDose()
      use(1)
      use('糖瓶架')
      use('糖泵')
      use('糖瓶架')
      use(1)
    }
    if (timed) operate(s, '糖泵', 0)
    else use('糖泵')
  }
  if (timed) finishDose()
  assert.equal(s.hands[0].sugar ?? 0, label.sugar)
  if (label.ice) use('加冰')
  use('封杯')
  for (let j = 0; j < 4; j++) {
    tick(s, 0.24)
    use('摇匀')
  }
  assert.equal(s.hands[0].shakes, 4)
}
export function earnBooking(seed, onOrder) {
  let s = fresh()
  if (seed != null) s.book.seed = seed
  for (const key of Object.keys(menu))
    if (key !== 'latte') act(s, '下架' + key, 0)
  for (const cups of seed == null ? [3, 3, 5] : [1, 1, 2]) {
    act(s, '接单开关', 0)
    while (s.served < cups) {
      while (!s.book.queue.length) {
        assert.ok(s.book.accepting)
        tick(s, Math.max(0.01, s.book.next - s.time))
      }
      const o = s.book.queue[0]
      if (!s.served) latteMorning(s)
      tick(s, 0.5)
      onOrder?.(s, o)
      const left = o.left
      for (let j = 0; j < left; j++) {
        makeLatte(s)
        const result = act(s, '出餐', 0)
        assert.equal(s.hands[0], null, result)
      }
    }
    act(s, '接单开关', 0)
    if (s.day === 3) act(s, '订奶', 0)
    resetStations(s)
    const result = act(s, '打烊', 0)
    assert.equal(s.phase, 'closed', result)
    act(s, '次日', 0)
    s = restore(JSON.parse(JSON.stringify(s)))
  }
  assert.equal(reservations(s)[0]?.guest, '跑团老秦')
  return s
}
