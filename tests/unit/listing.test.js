import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
import { menu } from '../../src/drinks.js'
test('下架只拦新单，既有杯签仍可交付，重新上架不补发', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  act(s, '下架melon', 1)
  tick(s, 27)
  assert.equal(s.ledger.unlisted, 1)
  assert.equal(s.printer.roll.length, 1)
  s.hands[0] = { fruit: true, tea: 300, ice: true, lid: true, hits: 4 }
  act(s, '标签机', 0)
  act(s, '出餐', 0)
  assert.equal(s.served, 1)
  act(s, '上架melon', 0)
  tick(s, 26)
  assert.equal(s.book.queue.length, 1)
  assert.equal(s.book.serial, 2)
})
test('拼单缺一款就整单不接，不扣评价，跨日保留菜单', () => {
  const s = fresh()
  s.book.locals = 8
  act(s, '下架boba', 0)
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  assert.equal(s.ledger.unlisted, 5)
  assert.equal(s.book.queue.length, 0)
  assert.equal(s.book.trust, 0)
  act(s, '打烊', 0)
  const t = restore(JSON.parse(JSON.stringify(s)))
  act(t, '次日', 0)
  assert.ok(t.book.off.boba)
  assert.equal(t.history[0].unlisted, 5)
})
test('全部下架仍能跨越截单时刻，老客不霸占后续到店机会', () => {
  const s = fresh()
  s.book.people = { 小区保安: { drink: 'melon', back: 1, streak: 3 } }
  for (const key of Object.keys(menu)) act(s, '下架' + key, 0)
  act(s, '接单开关', 0)
  tick(s, 53)
  act(s, '上架jasmine', 0)
  tick(s, 27)
  assert.equal(s.book.queue[0].drink, 'jasmine')
  act(s, '下架jasmine', 0)
  tick(s, 1800)
  assert.equal(s.book.serial, 1)
  assert.equal(s.book.accepting, false)
})
