import { pair } from './mixed-sugar.mjs'
import { act, tick } from '../src/shop.js'
import assert from 'node:assert/strict'

// Stage two tea bases and a cooked pot. The right-hand pearl tea teaches
// the dose, while the ordinary milk tea in pocket 1 is missing its milk.
export function milkClass(noIce = false) {
  const s = pair(false)
  s.money = 90
  s.kitchen.pot = { stage: 'ready', end: 60, left: 5 }
  s.book.queue[1].pickupAt = 70
  for (const c of s.hands) Object.assign(c, { tea: 220, until: 160 })
  const use = (id) => act(s, id, 0)
  for (const id of [
    3,
    '请店员',
    '取餐复秤',
    '店员装袋',
    '店员奶糖',
    '鲜奶',
    '打包袋',
    '甲位',
    3,
    '糖泵',
    ...(noIce ? [] : ['加冰']),
    '封杯',
    '甲位',
  ])
    use(id)
  for (const id of ['珍珠锅', '鲜奶', '糖泵', '糖泵', '封杯']) act(s, id, 1)
  for (let i = 0; i < 4; i++) {
    tick(s, 0.4)
    act(s, '摇匀', 1)
  }
  tick(s, 0.4)
  assert.equal(s.hands[1].shakes, 4)
  assert.equal(s.bays.甲位.readings[0].held, true)
  for (const [n, base] of [
    [1, { tea: 380 }],
    [2, { tea: 300, fruit: true, hits: 4, ice: true }],
  ]) {
    act(s, '取杯', 0)
    act(s, '选签2/' + n, 0)
    Object.assign(s.hands[0], base, { lid: true, until: 160 })
    act(s, '甲位', 0)
  }
  return s
}

// Pack the example and make the same assignment with or without a lesson.
export function milkBag(teach = true, noIce = false) {
  const s = milkClass(noIce)
  if (teach) assert.match(act(s, '取餐复秤', 1), /130 毫升/)
  act(s, '甲位', 1)
  assert.equal(s.bays.甲位.cups.length, 4)
  act(s, '取餐复秤', 1)
  return s
}
