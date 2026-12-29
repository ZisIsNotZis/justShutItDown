import { room, command } from '../../src/coop.js'
import { sixthRoutes } from '../../tools/sim/simulate-sixth.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { regular, tomorrow, serveRed } from '../../tools/red-regular.mjs'
import {
  redRouteStamp,
  prepDemand,
  prepReport,
  plannedWater,
} from '../../src/prep-screen.js'
import { openAccount } from '../../tools/account-fixture.mjs'

for (const grouped of [false, true])
  test('四杯带来九杯，原杯号交付 · ' + (grouped ? '按款' : '接龙'), () => {
    let s = regular()
    assert.match(act(s, '看明早', 1), /3 → 2/)
    s = tomorrow(s)
    assert.equal(plannedWater(s), 4)
    assert.match(act(s, '看备料', 1), /2 → 3/)
    assert.equal(plannedWater(s), 5)
    if (grouped) assert.match(act(s, '看备料', 1), /3 → 2/)
    const pots = grouped ? 2 : 3
    assert.equal(prepReport(s).batch.redSpare, grouped ? 0 : 1000)
    act(s, '烧水机', 0)
    act(s, '按单烧水', 0)
    act(s, '急单先印', 0)
    assert.ok(s.rushPrinter)
    const o = openAccount(s)
    assert.equal(o.qty, 9)
    tick(s, 0.22)
    s = restore(JSON.parse(JSON.stringify(s)))
    act(s, '看备料', 1)
    assert.equal(s.book.people.跑团老秦.groupRed, undefined)
    assert.equal(s.printer.roll.length, 9)
    for (const l of s.printer.roll)
      assert.equal(l.drink, o.items[l.n - 1].drink)
    assert.deepEqual(
      s.printer.roll.map((l) => l.n),
      grouped ? [1, 3, 5, 7, 2, 4, 6, 8, 9] : [1, 2, 3, 4, 5, 6, 7, 8, 9],
    )
    assert.equal(prepDemand(s).redPots, pots)
    serveRed(s, 9)
    assert.equal(s.served, 9)
    assert.equal(s.ledger.flows.售茶, 9500)
    assert.equal(s.ledger.flows.红茶滤包, -200 * pots)
    assert.equal(s.ledger.water, pots + 2)
    assert.equal(s.ledger.blackWaste || 0, grouped ? 0 : 200)
    assert.equal(s.blackPot.ml, grouped ? 0 : 800)
    assert.equal(s.book.people.跑团老秦.event, '三袋分茶')
    s = tomorrow(s)
    const booking = openAccount(s)
    assert.equal(booking.qty, 12)
    assert.equal(booking.event, '三袋分茶')
    assert.match(booking.note, /#5/)
    serveRed(s, 12)
    assert.equal(s.ledger.flows.售茶, 9200)
  })

test('搭档同时改签序只改一次，下架后旧指令失效，手持物不改设置', () => {
  const s = room(tomorrow(regular()))
  const id = '看备料',
    h = 1
  for (const p of s.positions) Object.assign(p, { x: 3, z: 1 })
  const packet = () => ({ id, h, redRoute: redRouteStamp(s, id, h) })
  const first = packet()
  assert.match(command(s, 1, first), /3 → 2/)
  assert.match(command(s, 0, first), /已变/)
  const next = packet()
  s.book.off.blackPearl = true
  assert.match(command(s, 1, next), /已变/)
  assert.equal(plannedWater(s), 0)
  s.book.off.blackPearl = false
  s.hands[1] = { tool: '红茶包' }
  assert.match(command(s, 0, next), /空手/)
  assert.equal(plannedWater(s), 4)
})

test('缺口预留随改签重算，已经锁定的烧水量仍由老板决定', () => {
  const s = tomorrow(regular())
  act(s, '货架感应', 0)
  act(s, '算缺口', 0)
  const before = prepReport(s)
  assert.equal(before.red.gap, 3)
  act(s, '按单烧水', 0)
  assert.equal(s.boiler.limit, 5)
  act(s, '看备料', 1)
  assert.equal(s.boiler.limit, 5)
  assert.match(prepReport(s).route.join(' '), /现需 4 升/)
  act(s, '算缺口', 0)
  const after = prepReport(s)
  assert.equal(after.red.gap, 2)
  assert.equal(before.quote.prep.tea - after.quote.prep.tea, 200)
  assert.equal(before.quote.prep.water - after.quote.prep.water, 8)
})
test('接龙超时不续订，缺少下一单的茉莉鲜奶也不替客人拍板', () => {
  for (const late of [false, true]) {
    const s = tomorrow(regular())
    act(s, '看备料', 1)
    const o = openAccount(s)
    if (late) tick(s, o.due - s.time + 1)
    else {
      act(s, '下架latte', 0)
      assert.ok(s.book.off.latte)
      serveRed(s, 9)
    }
    assert.equal(s.book.people.跑团老秦.reservedFrom, undefined)
  }
})

test('第六天从同一笔现金分支，手动关阀、定量阀和双员工三条路线均可闭店', () => {
  const rows = sixthRoutes()
  assert.equal(rows.length, 12)
  const limited = sixthRoutes(true)
  for (const [i, row] of rows.entries()) {
    const plan = limited[i]
    for (const key of [
      'reach',
      'manual',
      'delegate',
      'served',
      'sales',
      'errors',
      'waste',
      'beforeClose',
      'nextDay',
    ])
      assert.equal(plan[key], row[key], key)
    if (!row.manual) assert.equal(plan.tea, row.tea)
    assert.deepEqual(
      [plan.drained, plan.bill, row.drained, row.bill],
      [0, 32, 5, 72],
    )
    assert.equal(Math.round((plan.balance - row.balance) * 100), 40)
    assert.equal(row.sales, 9200)
    assert.equal(row.errors + row.waste, 0)
    assert.equal(row.served, 12)
    assert.ok(row.staffWalk > 0)
    assert.equal(row.nextDay, 7)
    if (row.delegate) {
      assert.equal(row.shelved, 3)
      assert.equal(row.ordered, 600)
      assert.equal(row.lifted, 1)
    } else assert.equal(row.ordered, 0)
  }
})

test('老秦九杯按原签序接尾茶，换走位仍能用两壶交齐', async () => {
  const { tailRoute } = await import('../../tools/sim/simulate-red-tail.mjs')
  const morning = tomorrow(regular())
  for (const reach of [0, 0.2, 0.35]) {
    const run = tailRoute(morning, '留尾', reach)
    assert.equal(run.served, 9)
    assert.equal(run.sold, 9500)
    assert.equal(run.pots, 2)
    assert.equal(run.tail, 100)
    assert.equal(run.discardedAndLeft, 0)
  }
})

test('会计的第九杯按老口味，跨日保留双珠，按款与接龙各按整份算壶', () => {
  const morning = tomorrow(regular({ double: true }))
  for (const grouped of [false, true]) {
    let s = structuredClone(morning)
    act(s, '看备料', Number(grouped))
    const frozen = structuredClone(s)
    const { route, batch } = prepReport(s)
    assert.match(route[0], grouped ? /恢复接龙预计 3 壶.*多用/ : /改按款预计 2 壶.*少用/)
    assert.deepEqual(s, frozen)
    assert.equal(batch.redSpare, grouped ? 45 : 1045)
    const demand = prepDemand(s)
    assert.deepEqual([demand.black, demand.pearls, demand.ice], [1955, 6, 1])
    const order = openAccount(s)
    assert.match(order.note, /9号双珠半糖加冰/)
    s = restore(JSON.parse(JSON.stringify(s)))
    const labels = s.printer.roll
    assert.deepEqual(labels.filter(l => l.extraPearls).map(l => l.n), [9])
    assert.deepEqual(labels.filter(l => l.ice).map(l => l.n), [9])
    serveRed(s, 9)
    assert.equal(s.ledger.flows.售茶, 9600)
    assert.equal(s.ledger.errors, 0)
    assert.equal(s.ledger.blackBrews, grouped ? 2 : 3)
    assert.equal(s.book.people.楼上会计.event, '三袋分茶')
  }
})

test('九人接龙只差一杯，评价认实际缺的杯号，八号缺杯不冒充九号', async () => {
  const { tailRoute } = await import('../../tools/sim/simulate-red-tail.mjs')
  const morning = tomorrow(regular({ double: true }))
  const result = tailRoute(morning, '接龙', 0.35, { delay: 0.4 })
  assert.equal(result.served, 8)
  assert.equal(result.review.n, 9)
  assert.match(result.review.reason, /就我没喝上/)
  const o = openAccount(morning)
  o.items.forEach((line, i) => { if (i !== 7) line.done = true })
  o.left = 1
  o.handoffs = [{ numbers: [1, 2, 3, 4, 5, 6, 7, 9] }]
  tick(morning, o.due - morning.time + 1)
  const review = morning.book.reviews[0]
  assert.equal(review.n, 8)
  assert.equal(review.name, '红茶珍珠鲜奶')
  assert.doesNotMatch(review.reason, /就我没喝上/)
})
