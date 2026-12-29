import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { earned, open, serve } from '../../tools/sim/simulate-office.mjs'
import { meltHint, meltedAt } from '../../src/cup-ice.js'
import { bayHint } from '../../src/packing.js'
import { reviewText } from '../../src/orders.js'
function iced(s) {
  s.hands[0] = { tea: 300, fruit: true, hits: 4 }
  act(s, '标签机', 0)
  act(s, s.ice.bin ? '加冰' : '制冰机', 0)
  assert.ok(s.hands[0].ice)
  act(s, '封杯', 0)
  assert.ok(s.hands[0].lid)
}
test('冰从落杯起算，化完不拒收，仍付全价但小叶不再满意', () => {
  const s = fresh()
  open(s)
  iced(s)
  const c = s.hands[0]
  assert.equal(meltHint(c, s.time), undefined)
  tick(s, 95)
  assert.match(meltHint(c, s.time), /冰碴/)
  tick(s, 25)
  const before = s.money
  assert.match(meltHint(c, s.time), /冰已化完/)
  act(s, '出餐', 0)
  assert.equal(s.money, before + 7)
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.ledger.meltedCups, 1)
  assert.equal(s.ledger.reply.outcome, '化冰')
  assert.equal(s.book.visits, 0)
  assert.equal(s.book.reviews[0].delta, -1)
  assert.match(reviewText(s.book.reviews[0]), /#1-1 西瓜茉莉 正常冰/)
})
test('五杯分批，早交的冰不追算，交时已化的杯号跨存档只扣一次', () => {
  for (const early of [true, false]) {
    let s = earned(3)
    open(s)
    iced(s)
    if (!early) tick(s, 120)
    act(s, '出餐', 0)
    if (early) tick(s, 120)
    s = restore(JSON.parse(JSON.stringify(s)))
    for (let n = 0; n < 4; n++) serve(s)
    const review = s.book.reviews[0]
    assert.equal(review.kind, early ? '好评' : '化冰')
    assert.equal(review.n, early ? undefined : 1)
    assert.equal(s.ledger.meltedCups ?? 0, early ? 0 : 1)
    assert.equal(s.ledger.reply.paid, 5)
  }
})
test('冰沙按自身时限，退杯不计交付损耗，化冰与果蝇只扣一次', () => {
  assert.equal(meltedAt({ blended: true, ice: 3, iceAt: [1, 2, 3] }), undefined)
  for (const disputed of [true, false]) {
    const s = fresh()
    open(s)
    iced(s)
    tick(s, 120)
    if (disputed) s.hands[0].tea = 130
    else s.book.queue[0].sawFlies = true
    act(s, '出餐', 0)
    assert.equal(s.ledger.meltedCups ?? 0, disputed ? 0 : 1)
    assert.deepEqual(
      s.book.reviews.map((r) => r.kind),
      [disputed ? '退杯' : '卫生'],
    )
  }
})
test('袋中旧冰首次恢复补时间，窗口核单倒计时能提前提醒', () => {
  let s = fresh()
  open(s)
  iced(s)
  const c = s.hands[0]
  delete c.iceAt
  s.hands[0] = null
  s.book.queue[0].pickupAt = s.time + 118
  s.bays.甲位 = { tool: '打包袋', cups: [c], placed: s.time }
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(meltedAt(s.bays.甲位.cups[0]), s.time + 120)
  assert.match(bayHint(s, '甲位'), /核单结束时冰会化完/)
  tick(s, 121)
  assert.equal(s.book.reviews[0].kind, '化冰')
})
test('从袋中抽杯再装入另一袋不会重置落冰时间', () => {
  const s = fresh()
  open(s)
  iced(s)
  const deadline = meltedAt(s.hands[0])
  act(s, 3, 0)
  s.hands[0] = { tool: '打包袋', cups: [] }
  act(s, 3, 0)
  tick(s, 70)
  act(s, 4, 0)
  assert.equal(meltedAt(s.slots[4]), deadline)
  s.hands[1] = { tool: '打包袋', cups: [] }
  act(s, 4, 1)
  tick(s, 50)
  assert.equal(meltedAt(s.hands[1].cups[0]), deadline)
  act(s, '出餐', 1)
  assert.equal(s.ledger.reputation.化冰, 1)
})
