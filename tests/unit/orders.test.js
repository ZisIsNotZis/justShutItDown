import { clearOldMelons } from '../../src/simulate-prep.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'

function openShop() {
  const s = fresh()
  act(s, '接单开关', 0)
  return s
}
function serve(s, ice = true) {
  s.hands[0] = { fruit: true, ice, tea: 300, hits: 4, lid: true }
  tick(s, 0.2)
  act(s, '标签机', 0)
  return act(s, '出餐', 0)
}
test('拒绝无单收钱，暂停期间继续计时，离店有记录', () => {
  const s = openShop()
  act(s, '接单开关', 0)
  act(s, '打烊', 0)
  assert.equal(s.day, 1)
  tick(s, 181)
  serve(s)
  assert.equal(s.money, 30)
  assert.ok(s.hands[0])
  assert.equal(s.book.reviews[0].id, 1)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue.length, 1)
})
test('去冰单匹配和退杯，不重复扣口碑', () => {
  const s = openShop()
  tick(s, 52.2)
  assert.deepEqual(
    s.book.queue.map((o) => o.id),
    [2, 3, 1],
  )
  serve(s, false)
  assert.equal(s.hands[0].label.id, 2)
  act(s, '出餐', 0)
  assert.equal(s.book.trust, -1)
  assert.equal(s.money, 30)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  serve(s)
  assert.equal(s.book.trust, -1)
  serve(s, false)
  assert.equal(s.money, 44)
  assert.equal(s.book.visits, 0)
})
test('多日复购产生团单，中途重载不重发或漏记', () => {
  let s = openShop()
  for (const qty of [1, 1, 1, 5, 30, 100]) {
    assert.equal(s.book.queue[0].qty, qty)
    act(s, '接单开关', 0)
    for (let i = 0; i < qty; i++) {
      tick(s, 15)
      serve(s)
      s = restore(JSON.parse(JSON.stringify(s)))
    }
    assert.equal(s.book.queue.length, 0)
    clearOldMelons(s)
    act(s, '打烊', 0)
    act(s, '次日', 0)
    act(s, '接单开关', 0)
  }
  assert.equal(s.book.contracts, 3)
  assert.equal(s.repeat, 138)
  assert.equal(s.money, 30 + 7 * 138 - 6 * 8 + 12 + 20 + 50)
})
test('旧存档初始化时保留双手与现金', () => {
  const s = openShop()
  delete s.book
  act(s, '取杯', 0)
  restore(s)
  restore(s)
  assert.equal(s.money, 29.7)
  assert.equal(s.book.queue.length, 1)
  assert.ok(s.hands[0])
})
test('满队、放弃、补位和评价不随帧长变化', () => {
  const a = openShop(),
    b = openShop()
  tick(a, 600)
  for (let i = 0; i < 600; i++) tick(b, 1)
  assert.deepEqual(a.book, b.book)
  assert.ok(a.book.queue.length <= 5)
  assert.ok(a.book.reviews.length > 0)
})
test('团单期间先照顾赶时间的同冰量散客，反复切换不刷单', () => {
  const s = openShop()
  s.book.visits = 3
  s.book.contracts = 2
  serve(s)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  act(s, '接单开关', 0)
  const group = s.book.queue[0]
  assert.equal(group.qty, 100)
  for (let i = 0; i < 4; i++) act(s, '接单开关', 0)
  assert.equal(s.book.queue.length, 1)
  tick(s, 27)
  assert.equal(s.book.queue.length, 2)
  serve(s)
  assert.equal(s.book.queue.length, 1)
  assert.equal(group.left, 100)
})

test('口碑影响新排程，旧单不改期，跨日保留实际变化', () => {
  const s = openShop()
  const next = s.book.next
  serve(s)
  assert.equal(s.book.next, next)
  assert.equal(s.book.reviews[0].delta, 1)
  tick(s, next + 0.1 - s.time)
  const o = s.book.queue[0]
  assert.equal(s.book.next, next + 24.5)
  act(s, '接单开关', 0)
  tick(s, 74)
  serve(s)
  assert.equal(s.book.reviews[0].id, o.id)
  assert.equal(s.book.reviews[0].kind, '久等')
  assert.equal(s.book.reviews[0].delta, -1)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  const t = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(t.day, 2)
  assert.deepEqual(t.history[0].reputation, {
    opening: 0,
    closing: 0,
    好评: 1,
    退杯: 0,
    久等: 1,
    取消: 0,
  })
  assert.equal(t.ledger.reputation, undefined)
})
test('推荐触底后超时仍有评价，日结不被二十条滚动记录截断', () => {
  const s = openShop()
  tick(s, 1250)
  assert.equal(s.book.reviews.length, 20)
  assert.ok(s.ledger.reputation.取消 > 20)
  assert.equal(s.book.trust, -4)
  assert.equal(s.book.reviews[0].delta, 0)
  assert.equal(s.book.reviews[0].limit, true)
})

test('旧评价不补造分值，接档后到达推荐上限不虚增', () => {
  const s = openShop()
  s.book.trust = 10
  s.book.reviews.push({ day: s.day, reason: '旧评价' })
  serve(s)
  assert.equal(s.book.reviews[0].delta, 0)
  assert.equal(s.book.reviews[0].limit, true)
  assert.equal(s.book.reviews[1].delta, undefined)
  assert.equal(s.ledger.reputation.partial, true)
  assert.equal(s.ledger.reputation.好评, 1)
})
