import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import {
  heating,
  warmHint,
  hotEnough,
  pearlDeadline,
  iceText,
} from '../../src/drinks.js'
import { warmMorning, warmDozen } from '../../tools/sim/simulate-warm.mjs'
import { pearlCounter } from '../../tools/pearl-velvet.mjs'
import { guide } from '../../src/guide.js'
import { coldRisk } from '../../src/packing.js'
import { packedCaps } from '../../src/bag-pocket.js'

test('热饮牌单独上架，旧档默认关闭，两勺齐才加热，读档复温不延长原料期限', () => {
  const old = fresh()
  delete old.book.off.hotPearl
  assert.equal(restore(old).book.off.hotPearl, true)
  let s = pearlCounter(null, 'hotPearl')
  const use = (id) => act(s, id, 0)
  const expiry = pearlDeadline(s.kitchen.pot)
  const left = s.kitchen.pot.left
  use('取杯')
  use('标签机')
  assert.equal(iceText(s.hands[0].label), '热饮')
  assert.equal(guide(s)[0], '珍珠锅')
  use('珍珠锅')
  use(1)
  use('茶阀')
  tick(s, 4)
  use('茶阀')
  tick(s, 6)
  assert.equal(s.slots[1].coolAt, undefined)
  assert.match(warmHint(s.slots[1], s.time, true), /还差珍珠 1 勺/)
  use(1)
  use('珍珠锅')
  assert.equal(s.kitchen.pot.left, left - 2)
  use(1)
  tick(s, 2)
  s = restore(structuredClone(s))
  tick(s, 3)
  use(1)
  use('封杯')
  const c = s.hands[0]
  assert.equal(c.until, Math.min(expiry, s.teaDate))
  assert.equal(c.pearls, 2)
  assert.equal(c.tea, 320)
  assert.ok(hotEnough(c, s.time))
  const bag = { cups: [c] }
  assert.equal(packedCaps(bag)[0].drink, 'hotPearl')
  assert.equal(coldRisk(bag, s.time + 61), c)
  tick(s, 61)
  assert.match(use('出餐'), /回温/)
  use('揭盖')
  use(1)
  tick(s, 5)
  use(1)
  assert.equal(s.hands[0].until, Math.min(expiry, s.teaDate))
  assert.equal(heating(c, c.until), false)
  use('封杯')
  use('出餐')
  assert.equal(s.ledger.flows.售茶, 700)
})
test('热茶不接盆瓜、勺珠和定量奶，拒绝时工具不扣料', () => {
  for (const [tool, id] of [
    ['瓜盆', '手中加瓜'],
    ['珍珠勺', '手中落珠'],
    ['定量奶壶', 0],
  ]) {
    const s = fresh()
    const c = { tea: 360, coolAt: 50, until: 300 }
    const item = { tool, count: 1, dates: [150], end: 100, until: 150 }
    s.hands[0] = item
    if (id === 0) s.slots[0] = c
    else s.hands[1] = c
    const before = structuredClone([item, c])
    assert.match(act(s, id, 0), /热饮/, tool)
    assert.deepEqual([item, c], before)
  }
})
test('半锅开局，连续四天用完六袋，次日补四袋正好够十二杯拼单', () => {
  const fourth = warmMorning(true, true)
  assert.equal(fourth.dry.count, 0)
  assert.equal(fourth.kitchen.pot.left, 6)
  const fifth = warmDozen(true)
  const o = fifth.book.queue[0]
  assert.equal(o.items.filter((line) => line.drink === 'hotPearl').length, 4)
  assert.equal(fifth.dry.count, 4)
  assert.equal(fifth.book.people.楼上会计.streak, 4)
})
