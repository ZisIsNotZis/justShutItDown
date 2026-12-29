import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { reservations } from '../../src/orders.js'
import { firstVisit, tomorrow, prepareShoot } from '../../tools/sim/simulate-photo.mjs'
test('设计部准时交齐才约拍，迟交和退杯都没有续单', () => {
  const s = firstVisit()
  assert.equal(s.book.photo.reservedFrom, 2)
  assert.match(s.book.reviews[0].reason, /海报/)
  assert.equal(reservations(firstVisit(157)).length, 0)
  assert.equal(reservations(firstVisit(0, true)).length, 0)
})
test('下架一款暂缓拍摄整单，恢复后下一次开门只印四签', () => {
  let s = tomorrow(firstVisit())
  act(s, '下架pink', 0)
  assert.equal(reservations(s)[0].off, true)
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue.length, 0)
  act(s, '上架pink', 0)
  s = tomorrow(s)
  act(s, '接单开关', 0)
  assert.deepEqual(
    s.printer.roll.map((l) => l.drink),
    ['sunset', 'pink', 'snow', 'latte'],
  )
  assert.equal(reservations(s).length, 0)
})
test('拍摄预订赶上五单满柜，保留来源，不占第六位', () => {
  const s = tomorrow(firstVisit())
  s.book.people = Object.fromEntries(
    ['一中小周', '楼上会计', '小区保安', '跑团老秦'].map((guest) => [
      guest,
      { drink: 'melon', ice: true, sugar: 0, back: 2, reservedFrom: 1 },
    ]),
  )
  act(s, '接单开关', 0)
  assert.equal(s.book.queue.length, 5)
  assert.equal(reservations(s)[0].p.reservedFrom, 2)
})
test('一号误摇换二号签，四杯乱序入袋，读档取货共收四十二元', () => {
  let s = prepareShoot()
  assert.equal(s.melon, 3)
  assert.equal(s.kitchen.milk, 260)
  assert.equal(s.tea, 2260)
  assert.match(s.book.queue[0].note, /#2/)
  act(s, '打包袋', 0)
  for (const i of [9, 11, 10, 8]) act(s, i, 0)
  act(s, '甲位', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, s.book.queue[0].pickupAt - s.time + 2.99)
  assert.equal(s.served, 0)
  tick(s, 0.02)
  assert.equal(s.served, 4)
  assert.equal(s.ledger.flows.售茶, 4200)
  assert.equal(s.ledger.errors, 0)
  assert.equal(reservations(s).length, 0)
})
