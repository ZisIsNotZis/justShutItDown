import { room, command } from '../../src/coop.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { visibleOffer, officeReply, invitation, officeClock } from '../../src/office.js'
import { earned, open, serve, next } from '../../tools/sim/simulate-office.mjs'
test('五次履约换来年会邀约，接三十杯后锁定期限和标签', () => {
  const s = earned()
  assert.deepEqual(visibleOffer(s), {
    qty: 100,
    take: 100,
    from: 5,
    day: 5,
    previous: 30,
    good: true,
  })
  act(s, '小叶接30', 0)
  open(s)
  act(s, '小叶接5', 0)
  assert.equal(visibleOffer(s), undefined)
  const o = s.book.queue[0]
  assert.deepEqual(
    [o.requested, o.qty, o.due - o.start, s.printer.roll.length],
    [100, 30, 900, 30],
  )
  tick(s, 900)
  assert.equal(s.ledger.missed, 30)
  assert.equal(visibleOffer(s).qty, 5)
})
test('不接不扣信任，散客仍来，次日从个人单开始', () => {
  const s = earned()
  const trust = s.book.trust
  act(s, '小叶接0', 0)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue.length, 0)
  assert.equal(s.book.trust, trust)
  tick(s, 26)
  assert.ok(s.book.queue.some((o) => !o.admin))
  act(s, '接单开关', 0)
  tick(s, 300)
  next(s)
  open(s)
  assert.equal(s.book.queue.find((o) => o.admin).qty, 1)
})
test('五杯失约后重试一杯，满意后再约五杯', () => {
  const s = earned(3)
  open(s)
  tick(s, 201)
  assert.equal(s.ledger.missed, 5)
  assert.equal(s.book.office.qty, 1)
  next(s)
  open(s)
  serve(s)
  assert.equal(visibleOffer(s).qty, 5)
})
test('当天交完可回话，空手回复跨日保存，分接五杯不会跳到一百', () => {
  let s = earned(3)
  open(s)
  for (let i = 0; i < 5; i++) serve(s)
  assert.equal(visibleOffer(s).qty, 30)
  act(s, '捣棒', 0)
  act(s, '小叶接5', 0)
  assert.equal(visibleOffer(s).take, 30)
  act(s, '小叶接5', 1)
  act(s, '捣棒', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  next(s)
  open(s)
  assert.equal(s.book.queue[0].qty, 5)
  for (let i = 0; i < 5; i++) serve(s)
  assert.equal(visibleOffer(s).qty, 30)
})
test('下架期间不开团单', () => {
  const s = earned()
  s.book.off = { melon: true }
  act(s, '小叶接5', 0)
  assert.equal(visibleOffer(s).take, 100)
  open(s)
  assert.equal(s.ledger.office.take, 0)
  assert.equal(s.book.queue.length, 0)
  assert.equal(visibleOffer(s), undefined)
})
test('搭档回话后店主开门，迟到的改量请求不会重开订单', () => {
  const s = room(earned())
  s.positions[0].x = 1.45
  command(s, 1, { id: '小叶接30', h: 1 })
  command(s, 0, { id: '接单开关', h: 0 })
  command(s, 1, { id: '小叶接0', h: 1 })
  assert.deepEqual(
    s.book.queue.map((o) => o.qty),
    [30],
  )
  assert.equal(s.ledger.office.take, 30)
})

test('从头两次试喝到部门会，按成交日保存回复，开新单不显示旧话', () => {
  const s = earned(1)
  assert.match(officeReply(s).text, /店名/)
  open(s)
  assert.equal(officeReply(s), undefined)
  serve(s)
  assert.match(officeReply(s).text, /替他们带/)
  next(s)
  open(s)
  serve(s)
  const r = officeReply(s)
  assert.deepEqual([r.day, r.id, r.paid, r.next], [3, 3, 1, 5])
  act(s, '小叶接0', 0)
  next(s)
  assert.deepEqual(officeReply(s), r)
  assert.match(invitation(s, visibleOffer(s)).join(' '), /部门开会/)
  open(s)
  assert.equal(officeReply(s), undefined)
  assert.equal(s.history[0].reply.next, 5)
})
test('五杯只拿到四杯，下一回先试一杯，旧档无原因不补造', () => {
  const s = earned(3)
  open(s)
  for (let i = 0; i < 4; i++) serve(s)
  tick(s, 200)
  const r = officeReply(s)
  assert.deepEqual([r.outcome, r.paid, r.qty, r.next], ['取消', 4, 5, 1])
  assert.match(r.text, /只拿到 4 杯/)
  delete s.ledger.reply
  assert.equal(officeReply(s), undefined)
})
test('退杯重做后仍能回看第一次错在哪一杯，晚交单独算', () => {
  const s = earned(0)
  open(s)
  s.hands[0] = { tea: 100, ice: true, lid: true, fruit: true, hits: 4 }
  act(s, '标签机', 0)
  act(s, '出餐', 0)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  tick(s, 1)
  serve(s)
  assert.match(officeReply(s).text, /第 1 杯退过.*少给/)
  const late = earned(0)
  open(late)
  tick(late, 120)
  serve(late)
  assert.equal(officeReply(late).outcome, '久等')
  assert.match(officeReply(late).text, /137 秒/)
})

test('五杯邀约写清两条线，按时交齐、久等和超时撤单分别落到真实回话', () => {
  for (const time of [150, 150.01, 200]) {
    const s = earned(3)
    assert.match(invitation(s, visibleOffer(s)).join(' '), /150 秒内交齐 · 200 秒撤单/)
    open(s)
    for (let i = 0; i < 4; i++) serve(s)
    const o = s.book.queue[0]
    tick(s, o.start + time - s.time)
    if (time === 200) {
      assert.equal(officeClock(s), undefined)
      assert.equal(s.ledger.reply.paid, 4)
      assert.equal(s.ledger.reply.outcome, '取消')
      continue
    }
    const card = officeClock(s)
    assert.equal(card.risk, time > 150)
    assert.match(card.note, time > 150 ? /一杯/ : /30 杯/)
    serve(s)
    assert.equal(s.ledger.reply.next, time > 150 ? 1 : 30)
    assert.equal(s.ledger.reply.outcome, time > 150 ? '久等' : '')
  }
})

test('小叶试喝只引用最近失败的订单，跨读档交好一次便恢复邀约，下一笔不重复翻旧账', () => {
  let s = earned(3)
  open(s)
  for (let i = 0; i < 4; i++) serve(s)
  tick(s, 200)
  next(s)
  open(s)
  assert.match(officeClock(s).note, /少了 1 杯/)
  assert.match(act(s, '窗口', 0), /别少了/)
  s = restore(JSON.parse(JSON.stringify(s)))
  serve(s)
  assert.equal(officeReply(s).recovered, 4)
  assert.equal(officeReply(s).next, 5)
  next(s)
  open(s)
  assert.equal(s.book.queue[0].retry, undefined)
  for (let i = 0; i < 5; i++) serve(s)
  assert.equal(officeReply(s).recovered, undefined)
  assert.equal(officeReply(s).next, 30)
})

test('小叶试喝再退杯不算挽回，旧档缺失原回话不补造原因', () => {
  for (const old of [false, true]) {
    const s = earned(3)
    open(s)
    tick(s, 200)
    next(s)
    if (old) delete s.history[0].reply
    open(s)
    assert.equal(!!s.book.queue[0].retry, !old)
    s.hands[0] = { tea: 100, ice: true, lid: true, fruit: true, hits: 4 }
    act(s, '标签机', 0)
    act(s, '出餐', 0)
    assert.match(officeClock(s).note, /退过杯/)
    act(s, '倒掉', 0)
    act(s, '清洗站', 0)
    tick(s, 1)
    serve(s)
    assert.equal(officeReply(s).recovered, undefined)
    next(s)
    open(s)
    assert.match(officeClock(s).note, /第 1 杯退过/)
  }
})
