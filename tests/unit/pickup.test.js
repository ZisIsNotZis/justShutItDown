import { focusTicket } from '../../src/guide.js'
import { timeEstimate, intakeStatus, divert } from '../../src/intake.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { line } from '../../src/guests.js'
import { tasks } from '../../src/hygiene.js'

function setup() {
  const s = fresh()
  s.book.locals = 10
  act(s, '接单开关', 0)
  tick(s, 1)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  act(s, 0, 0)
  tick(s, 26)
  act(s, '接单开关', 0)
  act(s, '打包袋', 0)
  act(s, '甲位', 0)
  for (let i = 0; i < 2; i++) {
    s.hands[i] = { tea: 380, ice: false, lid: true, until: 170 }
    act(s, '标签机', i)
    assert.equal(s.hands[i].label.id, 2)
  }
  return s
}
function full() {
  const s = setup()
  act(s, '甲位', 0)
  act(s, '甲位', 1)
  act(s, '甲位吸管', 0)
  act(s, '甲位吸管', 0)
  act(s, '甲位封袋', 0)
  return s
}
test('取餐台允许双手续装，骑手不占现场队首，读档后两杯一次收款', () => {
  const s = setup()
  assert.deepEqual(
    line(s).map((o) => o.id),
    [1],
  )
  assert.match(act(s, '出餐', 1), /骑手单/)
  act(s, '甲位', 0)
  tick(s, 49)
  assert.equal(s.served, 0)
  act(s, '甲位', 1)
  act(s, '甲位吸管', 0)
  act(s, '甲位吸管', 0)
  act(s, '甲位封袋', 0)
  tick(s, 2)
  const t = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(t.bays.甲位.cups.length, 2)
  tick(t, 1)
  assert.equal(t.bays.甲位, null)
  assert.equal(t.served, 2)
  assert.equal(t.ledger.flows.售茶, 800)
  assert.equal(t.book.reviews[0].wait, 53)
  tick(t, 50)
  assert.equal(t.served, 2)
})
test('长步长和秒级推进结果相同，超时优先于同刻取件', () => {
  const s = full(),
    t = full()
  tick(s, 170)
  for (let i = 0; i < 170; i++) tick(t, 1)
  assert.deepEqual(s, t)
  assert.equal(s.served, 2)
  const late = full()
  late.book.queue.find((o) => o.riderAt).due = 71
  tick(late, 44)
  assert.equal(late.served, 0)
  assert.equal(late.ledger.missed, 2)
  assert.ok(late.bays.甲位.cups.every((c) => c.label.void))
  assert.ok(tasks(late).includes('清空取餐台'))
})
test('临时取回取消取件，改位后重新等待，过期或错冰不得收走', () => {
  const s = full()
  tick(s, 43)
  act(s, '甲位', 1)
  act(s, '乙位', 1)
  tick(s, 1)
  assert.equal(s.served, 0)
  s.bays.乙位.cups[1].until = 73
  tick(s, 2)
  assert.match(s.bays.乙位.problem, /回收/)
  assert.equal(s.served, 0)
  const t = full()
  t.bays.甲位.cups[1].ice = true
  tick(t, 100)
  assert.equal(t.ledger.errors, 1)
  assert.equal(t.served, 0)
  assert.equal(t.book.reviews.length, 1)
  assert.match(t.bays.甲位.problem, /去冰/)
})
test('袋位有限，不覆盖已有袋，脏手不得提袋，旧档补空位', () => {
  const s = full()
  act(s, '打包袋', 0)
  const held = s.hands[0]
  act(s, '甲位', 0)
  assert.equal(s.hands[0], held)
  act(s, '乙位', 0)
  s.clean.hands[1] = true
  act(s, '甲位', 1)
  assert.equal(s.hands[1], null)
  assert.equal(s.bays.甲位.cups.length, 2)
  const legacy = fresh()
  delete legacy.bays
  assert.deepEqual(restore(legacy).bays, { 甲位: null, 乙位: null })
})

test('缺一支骑手等到超时，已接的旧档外卖没有新增要求', () => {
  const s = setup()
  act(s, '甲位', 0)
  assert.match(act(s, '甲位吸管', 1), /腾出/)
  act(s, '甲位', 1)
  act(s, '甲位吸管', 0)
  const old = restore(JSON.parse(JSON.stringify(s)))
  delete old.book.queue.find((o) => o.riderAt).straws
  delete old.book.queue.find((o) => o.riderAt).sealRequired
  tick(old, 50)
  assert.equal(old.served, 2)
  tick(s, 170)
  assert.equal(s.served, 0)
  assert.ok(s.bays.甲位.cups.every((c) => c.label.void))
})

function timedRider() {
  const s = full()
  for (const id of ['装备料屏', '按时接单', '按时接单']) act(s, id, 0)
  assert.equal(s.book.secondsPerCup, 35)
  return s
}
test('同一批待交三杯，骑手袋交台后能接下散客，提回就得按原工作量算', () => {
  const s = timedRider()
  assert.deepEqual(timeEstimate(s), { packed: 2, spare: 110 })
  assert.match(intakeStatus(s), /待交 3 杯.*取餐台待核 2 杯/)
  const held = restore(JSON.parse(JSON.stringify(s)))
  act(held, '甲位', 0)
  assert.equal(timeEstimate(held).packed, 0)
  for (const t of [s, held]) {
    act(t, '接单开关', 1)
    tick(t, 27)
    assert.equal(t.served, 0)
    assert.equal(t.ledger.flows.售茶, undefined)
  }
  assert.equal(s.book.serial, 3)
  assert.equal(held.book.serial, 2)
  assert.equal(held.ledger.timeAway.orders, 1)
  tick(s, 17)
  assert.equal(s.served, 2)
  assert.equal(s.ledger.flows.售茶, 800)
  assert.equal(timeEstimate(s).packed, 0)
})
test('未封、少管、核单撞截止或品质保不到核完的袋子不释放工时', () => {
  for (const change of [
    (b) => (b.sealed = false),
    (b) => b.straws--,
    (b) => (b.cups[0].until = 71),
    (b) => (b.cups[0].foamUntil = 71),
    (b) => (b.cups[1].slushUntil = 70),
    (b) => (b.problem = '退杯'),
  ]) {
    const s = timedRider()
    change(s.bays.甲位)
    assert.equal(timeEstimate(s).packed, 0)
  }
  const s = timedRider()
  s.book.queue[1].due = 71
  assert.equal(divert(s, 1, 300), true)
  assert.equal(timeEstimate(s).packed, 0)
})
test('收银台不预知做错冰量，等到骑手退杯才恢复整袋工作量', () => {
  const s = timedRider()
  s.bays.甲位.cups[1].ice = true
  assert.equal(timeEstimate(s).packed, 2)
  tick(s, 44)
  assert.equal(s.ledger.errors, 1)
  assert.equal(timeEstimate(s).packed, 0)
  assert.equal(s.served, 0)
})

test('固定合算等骑手核单时可接下一签，封签破损、过期风险、临走前来不及核单都先处理原袋', () => {
  const s = full()
  const rider = s.book.queue.find((o) => o.riderAt != null)
  s.book.queue = [rider, { id: 3, qty: 1, left: 1, drink: 'melon', due: 350 }]
  s.slots.fill(null)
  s.printer.roll = [{ id: 3, n: 1, drink: 'melon', at: 0 }]
  s.prepPage = 'orders'
  assert.equal(focusTicket(s, true)?.id, undefined)
  act(s, '固定合算', 0)
  assert.equal(focusTicket(s, true)?.id, 3)
  assert.equal(focusTicket(s, false)?.id, undefined)
  for (const change of [
    (t) => (t.bays.甲位.sealed = false),
    (t) => (t.bays.甲位.straws = 0),
    (t) => (t.bays.甲位.cups[0].until = rider.riderAt + 3),
    (t) => (t.book.queue[0].due = rider.riderAt + 3),
    (t) => (t.bays.甲位.problem = '复核'),
  ]) {
    const t = structuredClone(s)
    change(t)
    assert.notEqual(focusTicket(t, true)?.id, 3, String(change))
  }
})
