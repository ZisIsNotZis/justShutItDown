import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { enqueue } from '../../src/labels.js'
import { snowHint, stratified, volume } from '../../src/drinks.js'
import { sunsetBase, pinkOrder } from '../../tools/pink-fixture.mjs'
function pour(s) {
  for (let i = 0; i < 16; i++) {
    tick(s, 0.1)
    act(s, '分茶2', 0, 0.1)
  }
  assert.ok(stratified(s.slots[2]))
}
test('西瓜雪线不触发感应阀、机摇，二次捣瓜破层', () => {
  const s = sunsetBase()
  s.sensor = s.auto = true
  act(s, 2, 1)
  act(s, 1, 1)
  assert.match(act(s, '茶阀', 1), /雪线/)
  assert.equal(s.open, false)
  act(s, 1, 1)
  act(s, 2, 1)
  pour(s)
  const c = s.slots[2]
  assert.ok(Math.abs(volume(c) - 460) < 1e-6)
  assert.match(snowHint(c), /150\/150/)
  const t = restore(JSON.parse(JSON.stringify(s)))
  act(t, 2, 1)
  act(t, '暴锤', 1)
  assert.equal(stratified(t.hands[1]), false)
  s.money = 90
  for (const id of ['摇茶机', 2, '封杯', 11]) act(s, id, 1)
  assert.deepEqual(s.shaker.jobs, {})
})
test('先分层再放瓜、补捣不成西瓜雪线', () => {
  const s = sunsetBase()
  const c = s.slots[2]
  c.fruit = false
  c.hits = 0
  s.melon = 1
  s.fruitDates = [100]
  pour(s)
  for (const id of [2, '加瓜', '暴锤', '暴锤', '暴锤', '暴锤']) act(s, id, 1)
  assert.equal(c.hits, 4)
  assert.equal(stratified(c), false)
  assert.match(snowHint(pinkOrder(13).hands[0]), /差 1 锤/)
})
test('摇散的西瓜雪线换签改做全糖正常冰西瓜鲜奶茶，原单仍待做', () => {
  const s = sunsetBase()
  pour(s)
  for (const id of [2, '封杯', '摇匀']) act(s, id, 1)
  assert.match(snowHint(s.hands[1]), /全糖正常冰西瓜鲜奶茶/)
  act(s, 2, 0)
  const next = {
    ...s.book.queue[0],
    id: ++s.book.serial,
    drink: 'pink',
    guest: '街坊',
  }
  s.book.queue.push(next)
  enqueue(s, next)
  tick(s, 0.3)
  act(s, '标签机', 0)
  assert.match(act(s, '标签机', 1), /改贴/)
  for (let i = 0; i < 3; i++) {
    tick(s, 0.25)
    act(s, '摇匀', 1)
  }
  act(s, '出餐', 1)
  assert.equal(s.ledger.flows.售茶, 1100)
  assert.deepEqual(
    s.book.queue.map((o) => o.drink),
    ['sunset'],
  )
})
