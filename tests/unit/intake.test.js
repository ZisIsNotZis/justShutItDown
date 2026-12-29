import { liveAccount, showIntake } from '../../src/live-account.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
import { outstanding, intakeStatus, divert, bookingHint } from '../../src/intake.js'
import { earnBooking } from '../../tools/sim/simulate-regular.mjs'
import { command, room } from '../../src/coop.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
test('待交限额按整单计算，挡两杯外卖后仍接一杯散单，不打印空签', () => {
  const s = fresh()
  s.book.locals = 10
  act(s, '待交限2', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  assert.deepEqual(s.ledger.diverted, { orders: 1, cups: 2 })
  assert.equal(s.book.serial, 1)
  assert.equal(s.printer.roll.length, 1)
  const t = reload(s)
  tick(t, 26)
  assert.equal(outstanding(t.book), 2)
  assert.equal(t.book.serial, 2)
  assert.equal(t.printer.roll.length, 2)
  assert.equal(t.book.trust, 0)
  assert.equal(t.book.reviews.length, 0)
  assert.equal(t.ledger.missed, 0)
})
test('已承诺的五杯不受限，先交四杯后只再接一杯，暂停仍优先', () => {
  const s = fresh()
  s.book.visits = 3
  act(s, '待交限2', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  assert.equal(outstanding(s.book), 5)
  assert.equal(s.ledger.diverted.cups, 1)
  for (let i = 0; i < 4; i++) {
    s.hands[0] = { fruit: true, ice: true, tea: 300, hits: 4, lid: true }
    act(s, '标签机', 0)
    act(s, '出餐', 0)
  }
  assert.equal(outstanding(s.book), 1)
  tick(s, 26)
  assert.equal(outstanding(s.book), 2)
  act(s, '接单开关', 0)
  act(s, '待交限0', 0)
  tick(s, 35)
  assert.equal(s.book.serial, 2)
  act(s, '接单开关', 0)
  assert.equal(s.book.serial, 3)
})
test('熟客四杯预订照约出签，调低限额不改倒计时', () => {
  const s = earnBooking()
  act(s, '待交限2', 0)
  act(s, '接单开关', 0)
  const first = structuredClone(s.book.queue)
  assert.equal(first[0].qty, 4)
  act(s, '待交限8', 0)
  act(s, '待交限2', 0)
  assert.deepEqual(s.book.queue, first)
})
test('双席共用设置，空手才能改，跨日留设置不累计让走数', () => {
  const s = room()
  const set = (seat, id) => command(s, seat, { id, h: 0 })
  set(1, '待交限4')
  set(0, '取杯')
  assert.match(set(0, '待交限2'), /空手/)
  assert.equal(s.book.limit, 4)
  set(0, 1)
  set(1, '待交限2')
  assert.equal(s.book.limit, 2)
  const t = fresh()
  act(t, '待交限2', 0)
  act(t, '接单开关', 0)
  tick(t, 54)
  act(t, '接单开关', 0)
  tick(t, 180)
  act(t, '打烊', 0)
  act(t, '次日', 0)
  assert.equal(t.day, 2)
  assert.equal(t.book.limit, 2)
  assert.equal(t.ledger.diverted, undefined)
  assert.equal(t.history[0].diverted.cups, 1)
})

test('同一笔五杯团单每29秒交一杯，对照待交限制与让走、超时和口碑', () => {
  const runs = [0, 2, 4, 8].map((n) => {
    const s = fresh()
    s.book.visits = 3
    act(s, '待交限' + n, 0)
    act(s, '接单开关', 0)
    for (let i = 1; i <= 5; i++) {
      tick(s, 29)
      s.hands[0] = { tea: 300, fruit: true, hits: 4, lid: true, ice: true }
      act(s, '选签1/' + i, 0)
      act(s, '出餐', 0)
    }
    assert.equal(s.served, 5)
    return [
      s.ledger.diverted?.cups ?? 0,
      s.ledger.missed,
      outstanding(s.book),
      s.book.trust,
    ]
  })
  assert.deepEqual(runs, [
    [0, 1, 4, -1],
    [4, 0, 1, 1],
    [2, 0, 3, 1],
    [0, 1, 4, -1],
  ])
})

test('交四接一按已交的团单计，双人换档、读档和外卖都不重复占位', () => {
  let s = room()
  s.book.visits = 3
  command(s, 1, { id: '团交限4', h: 0 })
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].qty, 5)
  tick(s, 27)
  assert.equal(s.book.serial, 1)
  const serve = (n) => {
    s.hands[0] = { tea: 300, fruit: true, hits: 4, ice: true, lid: true }
    act(s, '选签1/' + n, 0)
    act(s, '出餐', 0)
    assert.equal(s.served, n)
  }
  for (let i = 1; i < 4; i++) serve(i)
  assert.match(intakeStatus(s), /还要交 1 杯/)
  serve(4)
  assert.match(intakeStatus(s), /可接一杯/)
  assert.equal(divert(s, 2), true)
  s = room(JSON.parse(JSON.stringify(s)))
  assert.match(intakeStatus(s), /可接一杯/)
  tick(s, 26)
  assert.equal(s.book.serial, 2)
  assert.equal(s.book.queue.find((o) => o.admin).lastSide, 4)
  act(s, '待交限0', 0)
  assert.ok(!s.book.paced)
  act(s, '团交限2', 0)
  s = room(JSON.parse(JSON.stringify(s)))
  tick(s, 26)
  assert.equal(s.book.serial, 2)
  serve(5)
  assert.match(intakeStatus(s), /平时限 2 杯/)
  tick(s, 26)
  assert.equal(s.book.serial, 3)
})
test('交够才接只在大团单生效，四杯预约仍用普通限额，持杯不能改', () => {
  const s = earnBooking()
  act(s, '团交限8', 0)
  act(s, '接单开关', 0)
  assert.match(intakeStatus(s), /平时限 8 杯/)
  act(s, '取杯', 1)
  assert.match(act(s, '待交限0', 1), /空手/)
  assert.equal(s.book.paced, true)
  assert.equal(divert(s, 2), false)
})

test('按时接单按最早到期试排，插单能赶上自己也不能挤掉已接单', () => {
  const s = fresh()
  assert.match(act(s, '按时接单', 0), /先装备料屏/)
  act(s, '装备料屏', 0)
  act(s, '团交限4', 0)
  act(s, '按时接单', 0)
  assert.equal(s.book.secondsPerCup, 25)
  assert.equal(s.book.paced, undefined)
  const later = { left: 2, due: 90 }
  s.book.queue.push(later)
  assert.equal(divert(s, 1, 26), false)
  assert.equal(divert(s, 2, 60), true)
  assert.equal(divert(s, 1, 25), true)
  assert.deepEqual(s.book.queue, [later])
  assert.deepEqual(s.ledger.timeAway, { orders: 2, cups: 3 })
  assert.match(intakeStatus(s), /最紧余量 40 秒/)
  later.left = 1
  assert.equal(divert(s, 2, 60), false)
  act(s, '待交限2', 0)
  assert.equal(s.book.secondsPerCup, undefined)
  assert.equal(divert(s, 1, 10), false)
  assert.deepEqual(s.ledger.diverted, { orders: 2, cups: 3 })
})
test('联机共用接单估时，读档保留档位，空手直接点不限取消', () => {
  let s = room()
  act(s, '装备料屏', 0)
  for (const seconds of [25, 35, 15, 25]) {
    command(s, 1, { id: '按时接单', h: 1 })
    s = room(JSON.parse(JSON.stringify(s)))
    assert.equal(s.book.secondsPerCup, seconds)
  }
  act(s, '取杯', 0)
  assert.match(act(s, '按时接单', 0), /空手/)
  assert.equal(s.book.secondsPerCup, 25)
  act(s, '待交限0', 1)
  assert.equal(s.book.secondsPerCup, undefined)
})
test('开门承诺的五杯照接，散客整单谢绝不出签，不扣口碑也不算超时', () => {
  let s = fresh()
  s.book.visits = 3
  act(s, '装备料屏', 0)
  act(s, '按时接单', 0)
  act(s, '按时接单', 0)
  act(s, '接单开关', 0)
  s = reload(s)
  assert.equal(s.book.queue[0].qty, 5)
  tick(s, 105)
  assert.ok(s.ledger.timeAway?.orders)
  assert.equal(s.ledger.missed, 0)
  assert.equal(s.book.trust, 0)
  assert.equal(s.printer.roll.length, outstanding(s.book))
})

test('试算和日结区分预估让走与已接超时，次日沿用秒数、清空当班让走数', () => {
  const s = fresh()
  for (const id of ['装备料屏', '按时接单', '接单开关']) act(s, id, 0)
  tick(s, 105)
  const live = liveAccount(s)
  act(s, '接单开关', 0)
  tick(s, 200)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.book.secondsPerCup, 25)
  assert.equal(s.ledger.timeAway, undefined)
  assert.equal(s.history[0].missed, 4)
  for (const report of [live, s.history[0]]) {
    const rows = []
    showIntake(
      report,
      () => {},
      (...row) => rows.push(row),
    )
    assert.deepEqual(rows, [
      ['限流让走', '1 单 · 1 杯'],
      ['其中预计来不及', '1 单 · 1 杯'],
    ])
  }
})

test('四杯短预约恢复接单时提醒插单，限额预览计入所有未交杯且不改接单', () => {
  const s = fresh()
  s.phase = 'service'
  s.book.queue = [
    { id: 1, guest: '楼上会计', qty: 4, left: 4, pickupAt: 60, due: 185 },
  ]
  s.time = 58
  const before = structuredClone(s.book)
  assert.match(
    bookingHint(s, '接单开关'),
    /楼上会计还差 4 杯.*127 秒\n散单可能排到前面.*限 4 杯/,
  )
  assert.match(bookingHint(s, '待交限2'), /先交 3 杯/)
  assert.match(bookingHint(s, '待交限8'), /还能接 4 杯/)
  assert.deepEqual(s.book, before)
  act(s, '待交限4', 0)
  assert.match(bookingHint(s, '接单开关'), /暂不接新散单/)
  assert.equal(divert(s, 1, 120), true)
  s.book.queue.push({ id: 2, left: 2, qty: 2 })
  assert.match(bookingHint(s, '待交限4'), /先交 3 杯/)
  s.book.accepting = true
  assert.equal(bookingHint(s, '接单开关'), '')
  assert.equal(bookingHint(s, '茶阀'), '')
  s.book.queue.shift()
  assert.equal(bookingHint(s, '待交限4'), '')
})

test('团单恢复前预览名额，只看已交付，切档不重复放行',()=>{
 const s=fresh()
 s.phase='service'
 const g={id:8,admin:true,qty:100,left:96}
 s.book.queue=[g]
 const hint=()=>bookingHint(s,'接单开关')
 assert.match(hint(),/96 杯.*\n.*Shift 点限 4/)
 act(s,'团交限4',0)
 assert.match(hint(),/可接一杯散单/)
 g.lastSide=4
 assert.match(hint(),/再交 4 杯/)
 g.left-=2
 assert.match(hint(),/再交 2 杯/)
 act(s,'待交限4',0)
 assert.match(hint(),/额度余 0 杯/)
 assert.equal(s.book.accepting,false)
})
