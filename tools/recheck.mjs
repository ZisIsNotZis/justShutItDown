import { availableCups } from '../src/cup-stock.js'
import { earned, open } from './sim/simulate-office.mjs'
import { meetingBags } from './scale-bag.mjs'
import { act, tick, restore } from '../src/shop.js'
import assert from 'node:assert/strict'

export function shortBag() {
  const s = meetingBags()
  s.money += 24
  for (const id of ['取餐复秤', '请店员', '店员装袋']) act(s, id, 0)
  act(s, '甲位', 1)
  return s
}
function melon(s, ice) {
  act(s, '取杯', 0)
  Object.assign(s.hands[0], {
    tea: 300,
    fruit: true,
    hits: 4,
    until: s.time + 240,
    ice,
    lid: true,
  })
  act(s, '标签机', 0)
}
export function officeBag() {
  const s = earned()
  open(s)
  for (const id of [
    '取餐复秤',
    '请店员',
    '店员装袋',
    '接杯区域',
    '接杯区域',
    '打包袋',
    '甲位',
  ])
    act(s, id, 0)
  assert.equal(s.book.queue[0].qty, 100)
  for (let n = 1; n <= 4; n++) {
    melon(s, n !== 2)
    act(s, '甲位', 0)
  }
  return s
}
export function run(enabled) {
  let s = officeBag()
  if (enabled) act(s, '取餐复秤', 1)
  const start = s.time
  let n = 4,
    recovered = false
  for (let i = 0; i < 10000 && s.served < 100; i++) {
    for (let pad = 3; pad <= 7 && n < 100; pad++) {
      if (!availableCups(s)) break
      if (s.slots[pad]) continue
      melon(s, false)
      Object.assign(s.hands[0], { ice: false, lid: false })
      assert.equal(s.hands[0].label.n, ++n)
      act(s, pad, 0)
    }
    tick(s, 0.1)
    if (!recovered && s.staff.pocketLift != null) {
      s = restore(JSON.parse(JSON.stringify(s)))
      recovered = true
    }
    if (!enabled && s.served === 96) break
  }
  return { s, n, recovered, elapsed: s.time - start }
}
