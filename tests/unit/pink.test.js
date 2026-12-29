import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { volume, errorFor, menu } from '../../src/drinks.js'
import { pinkOrder, ready } from '../../tools/pink-fixture.mjs'
test('西瓜鲜奶茶感应先验瓜，捣好再接，封杯摇匀收款', () => {
  const s = pinkOrder()
  act(s, 1, 0)
  assert.equal(s.open, false)
  tick(s, 1)
  assert.equal(s.slots[1].tea, 0)
  act(s, 1, 0)
  act(s, '暴锤', 0)
  act(s, 1, 0)
  tick(s, 2)
  assert.equal(s.slots[1].tea, 150)
  assert.equal(s.tea, 1350)
  for (const id of [1, '加冰', '鲜奶', '糖泵', '封杯']) act(s, id, 0)
  const c = s.hands[0]
  assert.equal(volume(c), 450)
  assert.equal(c.until, 103)
  assert.match(errorFor(c, c.label), /摇匀/)
  for (let i = 0; i < 4; i++) {
    tick(s, 0.23)
    act(s, '摇匀', 0)
  }
  act(s, '出餐', 0)
  assert.equal(s.ledger.flows.售茶, 1100)
  assert.equal(s.book.people.跑团老秦.drink, 'pink')
})
test('摇茶机续做瓜奶，满糖满冰茶量上限仍留空间', () => {
  const s = ready()
  s.shaker = { jobs: {}, finished: 0 }
  act(s, 11, 0)
  tick(s, 0.54)
  const restored = restore(JSON.parse(JSON.stringify(s)))
  tick(restored, 0.6)
  const c = restored.slots[11]
  assert.equal(errorFor(c, c.label), '')
  assert.equal(
    volume({ ...c, sugar: 2, tea: menu.pink.tea + menu.pink.tolerance }),
    480,
  )
  assert.match(errorFor({ ...c, hits: 3 }, c.label), /嚼/)
})
