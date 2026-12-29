import test from 'node:test'
import assert from 'node:assert/strict'
import { act, restore, fresh } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { guide } from '../../src/guide.js'
import { bookingRelay, finishWhileFilling } from '../../src/booking-relay.js'
import {
  compareRelay,
  crewRoute,
  relayShift,
} from '../../tools/sim/simulate-booking-relay.mjs'
import { previousShift } from '../../tools/sim/simulate-pressure.mjs'

function filling() {
  const s = fresh()
  const items = [1, 2].map((n) => ({
    n,
    id: 2,
    qty: 2,
    at: 0,
    drink: 'jasmine',
    ice: false,
    sugar: 0,
  }))
  s.book.queue = [{ id: 2, qty: 2, left: 2, pickupAt: 20, due: 160, items }]
  s.printer.roll = [{ ...items[1] }]
  s.slots[1] = { ...cup(), label: { ...items[0] }, tea: 30 }
  Object.assign(s, {
    auto: true,
    open: true,
    tea: 1000,
    teaDate: 200,
    valveRemaining: 350,
  })
  return s
}
test('只在有签有茶且定量阀匹配的预订中接力，手动阀、错签、脏手和配方变化退回普通跟单', () => {
  const s = filling()
  const next = (s) => bookingRelay(s, s.book.queue[0])
  assert.equal(next(s)[2].n, 2)
  for (const change of [
    (s) => (s.auto = false),
    (s) => (s.partner = {}),
    (s) => s.valveRemaining--,
    (s) => (s.tea = 240),
    (s) => (s.clean.hands[0] = true),
    (s) => (s.printer.roll[0].void = true),
    (s) => (s.printer.roll[0].at = 10),
    (s) => (s.printer.roll[0].sugar = 1),
    (s) => (s.slots[1].label.void = true),
    (s) => (s.book.queue[0].items[1].done = true),
  ]) {
    const copy = structuredClone(s)
    change(copy)
    assert.equal(next(copy), undefined)
  }
  s.hands[1] = cup()
  assert.equal(next(s)[0], '标签机')
  s.printer.roll[0].void = true
  assert.equal(next(s), undefined)
})
test('自动阀感应错量、手上杯过期时不催并行封杯', () => {
  const s = filling(),
    o = s.book.queue[0]
  s.hands[0] = { ...cup(), label: s.slots[1].label, tea: 380, until: 90 }
  s.slots[1].label = s.printer.roll.pop()
  assert.ok(finishWhileFilling(s, o))
  s.valveRemaining--
  assert.ok(!finishWhileFilling(s, o))
  s.valveRemaining++
  s.hands[0].until = 0
  assert.ok(!finishWhileFilling(s, o))
})
test('换单后两手满先放没贴签的杯子，下一步不会拿回来', () => {
  const s = filling()
  Object.assign(s, { phase: 'service', open: false })
  s.hands = [{ ...s.slots[1], tea: 380, until: 90 }, cup()]
  s.slots[1] = null
  const next = () =>
    guide(s, undefined, undefined, true, true, false, true, true)
  const [id, line] = next()
  assert.match(line, /右键点空圆垫/)
  act(s, id, 1)
  assert.equal(s.hands[1], null)
  assert.notEqual(next()[0], id)
})
test('临期按最早批次撤瓜，不能从远处、脏手、延迟重放或跨批扣货', () => {
  let s = room()
  Object.assign(s, { fruitDates: [15, 15, 16, 80], melon: 4 })
  const packet = { id: '撤临期瓜', h: 0, fruitLot: 15 }
  s.positions[0].x = 3
  command(s, 0, packet)
  assert.equal(s.melon, 4)
  s.positions[0].x = -2
  s.clean.hands[0] = true
  assert.match(command(s, 0, packet), /洗手/)
  s.clean.hands[0] = false
  assert.match(command(s, 0, packet), /撤瓜 2 份/)
  s = room(restore(JSON.parse(JSON.stringify(s))))
  s.time = 3
  s.positions[1].x = -2
  assert.match(command(s, 1, packet), /已换/)
  assert.deepEqual(s.fruitDates, [16, 80])
  assert.equal(s.ledger.wasteFruit, 2)
  assert.equal(s.ledger.earlyFruitWaste, 2)
  assert.equal(s.melon, 2)
})
test('第十一天接力与普通跟单对照，开放插单与员工接班都可完成清场', () => {
  const prev = previousShift()
  const [normal, parallel] = compareRelay(prev, -2)
  assert.ok(parallel.waiting < normal.waiting)
  assert.ok(parallel.overlap > 0)
  assert.equal(parallel.missed, 0)
  assert.ok(parallel.served > normal.served)
  assert.ok(relayShift(prev, 0, true).served > 100)
  const fastCrew = relayShift(prev, -3, true, crewRoute(3))
  assert.equal(fastCrew.errors, 0)
  assert.equal(fastCrew.missed, 0)
  assert.ok(fastCrew.waste < 1000)
  const crew = relayShift(prev, -2, true, crewRoute(3))
  const singles = { ...prev, leaves: { ...prev.leaves, singles: 1 } }
  const clean = relayShift(singles, -3, true, crewRoute(3))
  assert.equal(clean.pulls, 0)
  assert.equal(clean.missed, 0)
  // Exercise recovery separately. A clean run should not need a bad cup.
  let expired = false
  const recovery = relayShift(singles, -3, true, {
    ...crewRoute(3),
    afterAction(s) {
      if (expired) return
      const bag = Object.values(s.bays).find(
        (b) => b?.cups.length && b.cups[0].label.qty === 100,
      )
      if (!bag) return
      bag.cups[0].until = s.time
      expired = true
    },
  })
  assert.ok(expired)
  assert.ok(recovery.pulls > 0)
  assert.equal(recovery.missed, 0)
  assert.equal(recovery.served, clean.served)
  assert.equal(crew.missed, 0)
  assert.ok(crew.waste < 1000)
})

test('八秒接单的三条动线都交齐预订，分茶壶每次占手、归座', () => {
  const prev = previousShift()
  for (const shortStage of [false, 'left', 'right']) {
    let lifts = 0,
      returns = 0,
      milk = 0
    const r = relayShift(prev, -3, true, {
      shortStage,
      afterAction(s, id, line) {
        if (line.includes('取分茶壶，沿冰慢倒')) {
          assert.ok(s.hands.some((c) => c?.tool === '分茶壶' && c.tea >= 200))
          lifts++
        }
        if (line.includes('余茶留给下一杯')) {
          assert.ok(s.jug.dock)
          returns++
        }
        if (id === '订奶') milk++
      },
    })
    assert.equal(r.missed, 0)
    assert.equal(r.errors, 0)
    assert.ok(r.served >= 148)
    assert.equal(lifts, returns)
    assert.equal(lifts, 4)
    assert.ok(r.waste < 1000)
    assert.equal(milk, 2)
  }
})

test('定量阀先扣完本杯再算下一杯，桶底不够不让右手取杯', () => {
  const s = filling()
  const next = () => bookingRelay(s, s.book.queue[0])
  s.tea = s.valveRemaining + 60
  assert.equal(next(), undefined)
  s.tea = s.valveRemaining + 379
  assert.equal(next(), undefined)
  s.tea++
  assert.equal(next()[0], '取杯')
  s.book.queue[0].items[1].drink = s.printer.roll[0].drink = 'melon'
  s.tea = s.valveRemaining + 300
  assert.equal(next()[0], '取杯')
})
test('右手准备下一杯瓜茶，左手可选撤批，不丢唯一一批也不自动扣料', () => {
  const s = filling()
  const o = s.book.queue[0]
  o.items[1].drink = 'melon'
  s.hands[1] = { ...cup(), label: { ...o.items[1] } }
  s.melon = 2
  s.fruitDates = [s.time + 12, s.time + 40]
  const before = structuredClone(s)
  assert.equal(bookingRelay(s, o)[0], '撤临期瓜')
  assert.deepEqual(s, before)
  s.clean.hands[0] = true
  assert.equal(bookingRelay(s, o), undefined)
  s.clean.hands[0] = false
  s.fruitDates[1] = s.fruitDates[0]
  assert.equal(bookingRelay(s, o)[0], '加瓜')
})
