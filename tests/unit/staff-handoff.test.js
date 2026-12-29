import test from 'node:test'
import assert from 'node:assert/strict'
import { redHandoffs } from '../../tools/sim/simulate-red.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { staffAlert } from '../../src/staff.js'
import { schedule } from '../../src/pickup.js'

const snapshots = redHandoffs()
const load = (key) => restore(JSON.parse(JSON.stringify(snapshots[key])))

test('同单两袋已排核单，阿满先给第九杯加奶，原袋原位，读档只收三次袋款', () => {
  const s = load('full')
  assert.match(staffAlert(s), /先别提/)
  const at = schedule(s)[0].at
  tick(s, at - s.time - 1)
  assert.equal(s.served, 0)
  assert.equal(s.staff.hands[1].label.n, 9)
  assert.equal(s.staff.hands[1].milk, 130)
  assert.equal(s.bays.甲位.cups.length, 4)
  assert.equal(s.bays.乙位.cups.length, 4)
  for (const key of ['pour', 'open', 'pair']) {
    const t = load(key)
    tick(t, 50)
    assert.equal(t.served, 12)
    assert.equal(t.ledger.flows.售茶, 9200)
    assert.equal(t.ledger.flows.打包袋, -75)
    assert.equal(t.ledger.flows.鲜奶, -1200)
    assert.equal(t.ledger.errors, 0)
    assert.equal(t.kitchen.milk, 520)
  }
})

test('核单推迟、拦截、错料、过期、缺袋和临期奶都不抢接下一杯', () => {
  for (const change of [
    (s) => (s.book.queue[0].pickupAt += 30),
    (s) => (s.bays.甲位.readings = [{ held: true }]),
    (s) => (s.bays.乙位.cups[2].tea = 0),
    (s) => (s.bays.甲位.cups[1].until = schedule(s)[0].at),
    (s) => (s.bagStock = { left: 0, eta: null }),
    (s) => (s.kitchen.milkUntil = schedule(s)[1].at + 4),
  ]) {
    const s = load('full')
    change(s)
    tick(s, 10)
    assert.equal(s.kitchen.milk, 260, String(change))
    assert.equal(s.slots.filter((c) => c?.label).length, 4, String(change))
    assert.ok(!s.staff.hands.some(Boolean))
  }
})
test('走向奶柜时搭档取走两杯，或撤回奶糖分工，没有空开鲜奶', () => {
  for (const take of [true, false]) {
    const s = load('open')
    if (take) {
      act(s, 9, 0)
      act(s, 11, 1)
      assert.deepEqual(
        s.hands.map((c) => c.label.n),
        [11, 12],
      )
    } else act(s, '店员奶糖', 1)
    tick(s, 6)
    assert.equal(s.ledger.flows.鲜奶, -600)
    assert.equal(s.kitchen.milk, 0)
  }
})
test('只剩一杯时重新取杯再开奶，双手不预占，剩下的原签仍能交', () => {
  const s = load('open')
  act(s, 11, 0)
  tick(s, 0.25)
  assert.equal(s.staff.task, '接杯')
  tick(s, 13)
  act(s, 11, 0)
  tick(s, 22)
  assert.equal(s.served, 12)
  assert.equal(s.ledger.flows.鲜奶, -1200)
})

test('加奶中途核单推迟，原杯封好退回，恢复后只收一次款', () => {
  const s = load('pour')
  s.book.queue[0].pickupAt += 50
  tick(s, 12)
  const ninth = s.slots.find((c) => c?.label?.n === 9)
  assert.ok(ninth?.lid)
  assert.equal(ninth.milk, 130)
  assert.equal(s.served, 0)
  for (const bay of Object.values(s.bays)) assert.equal(bay.cups.length, 4)
  s.book.queue[0].pickupAt = s.time
  tick(s, 55)
  assert.equal(s.served, 12)
  assert.equal(s.ledger.flows.售茶, 9200)
  assert.equal(s.ledger.flows.鲜奶, -1200)
})
