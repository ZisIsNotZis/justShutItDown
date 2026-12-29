import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, act, restore } from '../../src/shop.js'
import {
  deliveryReadout,
  recordDelivery,
  deadlinePlan,
  pressureLine,
  divert,
  admitSide,
} from '../../src/intake.js'
import {
  compareDeadlines,
  previousShift,
  compareWalk,
} from '../../tools/sim/simulate-pressure.mjs'
import { liveAccount, showIntake } from '../../src/live-account.js'
import { room, command } from '../../src/coop.js'

test('倒排找最紧的整批截止时间，订单原顺序不变，交杯后重算', () => {
  const s = fresh()
  s.book.queue = [
    { id: 1, due: 2860, left: 100 },
    { id: 2, due: 390, left: 12 },
    { id: 3, due: 420, left: 12 },
    { id: 4, due: 450, left: 12 },
  ]
  assert.equal(pressureLine(s), '')
  assert.match(act(s, '快档接单', 1), /先装备料屏/)
  act(s, '装备料屏', 0)
  assert.deepEqual(deadlinePlan(s).tight, {
    id: 4,
    cups: 36,
    left: 450,
    rate: 12.5,
  })
  assert.equal(s.book.queue[0].id, 1)
  s.book.queue[1].left = 0
  assert.equal(deadlinePlan(s).tight.cups, 24)
  s.book.queue[2].left = 0
  assert.equal(deadlinePlan(s).tight.id, 1)
})
test('两席快档轮换，临界时不挤掉老单，换档不改旧单归属', () => {
  let s = room()
  act(s, '装备料屏', 0)
  for (const n of [12, 10, 8, 12]) {
    s.positions[1].x = 2.9
    command(s, 1, { id: '快档接单', h: 1 })
    s = room(JSON.parse(JSON.stringify(s)))
    assert.equal(s.book.secondsPerCup, n)
  }
  s.book.queue = [{ id: 1, due: 24, left: 1 }]
  assert.ok(divert(s, 1, 18))
  const o = { qty: 1 }
  admitSide(s, o)
  act(s, '按时接单', 0)
  assert.equal(o.budgetAtEntry, 12)
  assert.equal(s.book.secondsPerCup, 25)
  assert.ok(divert(s, 1, 55))
  const lines = []
  showIntake(
    liveAccount(s),
    (_, t) => lines.push(t),
    () => {},
  )
  assert.match(lines.join(' '), /12 秒档.*接 1 杯.*25 秒档/)
})
test('同一收班档进第十一天，老团单与预订不被拒，分档核对真实取消和收入', () => {
  const rows = compareDeadlines(previousShift())
  assert.deepEqual(rows[0].late, { 预订: 13 })
  for (const r of rows) {
    assert.equal(r.remaining, 0)
    assert.equal(r.served + r.missed >= 136, true)
    if (r.admission) {
      const a = r.admission
      assert.equal(a.accepted, a.cancelled + a.sold)
      assert.equal(a.away, r.rejected)
      assert.equal(r.served + r.missed, 136 + a.accepted)
    }
  }
  const ten = rows.find((r) => r.budget === 10)
  assert.equal(ten.missed, 0)
  assert.equal(ten.admission.sold, 8)
  assert.equal(rows.find((r) => r.budget === 8).missed, 0)
})
test('同一天计入走位，12 秒接完，10 秒档仍有逾期', () => {
  const rows = compareWalk(previousShift(), [-1, -2])
  for (const r of rows) {
    assert.equal(r.phase, 'closed')
    assert.equal(r.remaining, 0)
    assert.ok(r.metres > 250)
    assert.equal(r.missed, r.budget === 12 ? 0 : r.prepare ? 2 : 1)
  }
  assert.ok(rows[1].served > rows[0].served)
})

test('机动时间每队扣一次，换档和恢复后旧签仍记原账', () => {
  let s = room()
  act(s, '装备料屏', 0)
  act(s, '快档接单', 1)
  s.positions[1].x = 2.9
  command(s, 1, { id: '预留机动', h: 1 })
  s = room(JSON.parse(JSON.stringify(s)))
  assert.equal(s.book.margin, 15)
  assert.ok(divert(s, 2, 39))
  assert.ok(!divert(s, 2, 39.1))
  const o = { qty: 2 }
  admitSide(s, o)
  assert.equal(o.intakeKey, '12+15')
  const row = s.ledger.timedIntake[o.intakeKey]
  assert.equal(row.buffered, 2)
  act(s, '待交限0', 0)
  assert.equal(s.book.margin, undefined)
  const lines = []
  showIntake(
    liveAccount(s),
    (_, line) => lines.push(line),
    () => {},
  )
  assert.match(
    lines.join(''),
    /12 秒档 · 整队留 15 秒.*待交 2 杯.*其中 2 杯因保留机动时间/,
  )
})

test('保口碑保留候补原到店时间，预订从约定到店才计久等', () => {
  const s = fresh()
  act(s, '装备料屏', 0)
  act(s, '快档接单', 1)
  act(s, '保口碑', 1)
  s.time = 10
  assert.equal(divert(s, 1, 26), false)
  assert.equal(divert(s, 1, 26, 0), true)
  assert.equal(s.ledger.timedIntake['12~'].waitAway, 1)
  s.book.queue = [{ id: 7, start: 0, pickupAt: 28, due: 36, left: 1 }]
  assert.equal(divert(s, 1, 32), false)
  delete s.book.queue[0].pickupAt
  assert.equal(divert(s, 1, 32), true)
  act(s, '待交限0', 0)
  assert.equal(s.book.protectWait, undefined)
})

test('客席开保口碑后，同档散单分账，换档不改原签归属', () => {
  let s = room()
  act(s, '装备料屏', 0)
  act(s, '快档接单', 1)
  s.positions[1].x = 2.9
  command(s, 1, { id: '保口碑', h: 1 })
  s = room(JSON.parse(JSON.stringify(s)))
  assert.equal(s.book.protectWait, true)
  const o = { qty: 1 }
  admitSide(s, o)
  assert.ok(divert(s, 1, s.time + 14))
  act(s, '保口碑', 1)
  admitSide(s, { qty: 2 })
  assert.equal(o.intakeKey, '12~')
  assert.equal(s.ledger.timedIntake['12'].accepted, 2)
  const lines = []
  showIntake(
    liveAccount(s),
    (_, line) => lines.push(line),
    () => {},
  )
  assert.match(lines.join(''), /保口碑 · 散单接 1 杯.*1 杯防久等/)
})

test('备料屏按实交记最近一分钟，同刻多袋相加，窗口左开，重载不丢，换日清零', () => {
  let s = fresh()
  s.phase = 'service'
  s.book.queue = [{ id: 1, qty: 12, left: 12, due: 185 }]
  s.book.secondsPerCup = 10
  s.time = 5
  recordDelivery(s, 5)
  assert.equal(deliveryReadout(s), undefined)
  act(s, '装备料屏', 0)
  recordDelivery(s, 3)
  s.time = 25
  recordDelivery(s, 2)
  recordDelivery(s, 1)
  s.time = 64
  assert.equal(deliveryReadout(s).recent, null)
  s = restore(JSON.parse(JSON.stringify(s)))
  s.time = 65
  const reading = deliveryReadout(s)
  assert.equal(reading.recent, 3)
  assert.equal(reading.required, 7)
  assert.match(reading.warning, /无余量/)
  assert.equal(s.book.queue[0].left, 12)
  s.time = 85
  assert.equal(deliveryReadout(s).recent, 0)
  s.day++
  recordDelivery(s, 0)
  assert.equal(deliveryReadout(s).recent, null)
  assert.equal(s.book.deliveries.events.length, 0)
})
test('旧档装过备料屏不补造交付，未开按时接单只给读数，全在核袋不催单', () => {
  const s = fresh()
  s.prepPage = 'gross'
  s.phase = 'service'
  s.time = 100
  s.book.queue = [{ id: 1, left: 3, due: 240 }]
  const saved = restore(s)
  assert.equal(deliveryReadout(saved).recent, null)
  saved.time += 60
  assert.equal(deliveryReadout(saved).recent, 0)
  assert.equal(deliveryReadout(saved).warning, '')
  assert.equal(
    deliveryReadout(saved, { tight: null, packed: 3, spare: 0 }),
    undefined,
  )
})

test('第十一天预警后才切双手接力，保留已接单，按原期限交付', async () => {
  const { pressureRun } = await import('../../tools/sim/simulate-delivery-window.mjs')
  const previous = previousShift()
  const before = pressureRun(previous, -2, 0)
  const after = pressureRun(previous, -2, 0, undefined, true)
  assert.equal(after.first, before.first)
  assert.ok(after.first >= 60 && after.first < 300)
  assert.ok(before.missed > 0)
  assert.equal(after.missed + after.errors + after.remaining, 0)
  assert.ok(after.served >= before.served + before.missed)
})

test('同档十二秒接单，三路交齐同样的百杯，清运时机改变小叶下次询单', async () => {
  const { compareCleanup } = await import('../../tools/sim/simulate-pressure.mjs')
  const rows = compareCleanup(previousShift())
  for (const r of rows) {
    assert.equal(r.phase, 'closed')
    assert.equal(r.paid, 100)
    assert.equal(r.missed, 0)
    assert.equal(r.served, rows[0].served)
    assert.equal(r.net, rows[0].net)
  }
  const [late, self, crew] = rows
  assert.equal(late.organiser, late.order)
  assert.notEqual(late.first, late.organiser)
  assert.equal(late.outcome, '卫生')
  assert.equal(late.next, 30)
  for (const r of [self, crew]) {
    assert.equal(r.seen, 0)
    assert.equal(r.next, 100)
  }
  assert.ok(crew.metres < self.metres)
})
