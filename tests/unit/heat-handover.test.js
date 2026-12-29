import test from 'node:test'
import assert from 'node:assert/strict'
import { focusTicket, guide } from '../../src/guide.js'
import { restore } from '../../src/shop.js'
import { handoverFrames } from '../../tools/heat-handover-fixture.mjs'
import { warmRelay } from '../../tools/sim/simulate-warm-relay.mjs'
import { handoffRow } from '../../src/staff.js'

const { pickup, warming } = handoverFrames()
const focus = (s) => focusTicket(s, true, null, true)?.n
const hint = (s) =>
  guide(s, undefined, undefined, true, true, false, true, true)
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))

test('定量阀双手接力先贴下一签，单杯跟单仍守着原杯，两种时机都可恢复', () => {
  for (const [state, n] of [
    [pickup, 2],
    [warming, 7],
  ]) {
    const s = reload(state)
    const original = s.slots[2].label.n
    const before = structuredClone(s)
    assert.equal(focusTicket(s, true)?.n, original)
    assert.equal(focusTicket(s, false, null, true)?.n, original)
    assert.equal(focus(s), n)
    assert.equal(hint(s)[0], '取杯')
    assert.deepEqual(s, before)
    for (const change of [
      (t) => (t.auto = false),
      (t) => (t.staff.active = false),
      (t) => (t.clean.hands[0] = true),
      (t) => t.printer.roll[0].sugar++,
    ]) {
      const t = structuredClone(s)
      change(t)
      assert.equal(focus(t), original)
    }
  }
})

test('右垫决策逐帧复查，工人改派、珠量不足两杯或壶底不够时不抢用', () => {
  for (const change of [
    (s) => (s.staff.task = '候单'),
    (s) => (s.staff.target = 8),
    (s) => (s.staff.dirty[0] = true),
    (s) => (s.staff.portionDuty = false),
    (s) => (s.kitchen.pot.left = 3),
    (s) => (s.blackPot.ml = 154),
    (s) => (s.blackPot.until = s.time + 15),
    (s) => s.slots[2].label.sugar++,
    (s) => (s.slots[2].tainted = true),
  ]) {
    const s = reload(pickup)
    change(s)
    assert.equal(focus(s), 1, String(change))
  }
})

test('冷杯开做前检查阀、茶底、余期、感应器和接杯排', () => {
  for (const change of [
    (s) => (s.clean.sensorSmear = true),
    (s) => (s.tea = 219),
    (s) => (s.teaDate = s.time + 4),
    (s) => (s.staff.bagging = false),
    (s) => (s.jug = { running: true }),
    (s) => {
      for (const i of handoffRow(s, s.book.queue[0])) s.slots[i] ??= { tea: 12 }
    },
  ]) {
    const s = reload(warming)
    change(s)
    assert.equal(focus(s), 4, String(change))
  }
})

test('三种热饮接力，三档节奏下两种分工都交齐，收入和茶量与单杯一致', () => {
  for (const [milk, red] of [
    [true, true],
    [true, false],
    [false, false],
  ]) {
    for (const pace of [0.3, 0.5, 0.7])
      for (const duty of [true, false]) {
        const outcomes = [false, true].map((mode) => {
          let s
          const run = warmRelay(
            milk,
            duty,
            pace,
            (state) => {
              s = state
            },
            red,
            mode,
          )
          assert.equal(run.served, 12)
          assert.equal(s.ledger.errors, 0)
          return [s.ledger.flows.售茶, Math.round(s.tea), s.blackPot?.ml]
        })
        assert.deepEqual(...outcomes)
      }
  }
})
