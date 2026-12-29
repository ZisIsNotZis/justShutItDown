import { test } from 'node:test'
import assert from 'node:assert/strict'
import { milkBag, milkClass } from '../../tools/milk-recheck.mjs'
import { act, restore, tick } from '../../src/shop.js'
import { repairPlan, staffAlert } from '../../src/staff.js'
import { command, room } from '../../src/coop.js'
import { rackIntent } from '../../src/rack-intent.js'

test('同一袋四杯，珍珠样杯教会的鲜奶量能用于普通鲜奶茶，揭盖续档不重扣盖子', () => {
  const control = milkBag(false)
  tick(control, 44)
  assert.equal(control.served, 0)
  assert.match(staffAlert(control), /轻130g/)
  assert.equal(control.bays.甲位.cups.length, 4)
  let s = milkBag()
  const before = s.kitchen.milk
  const date = s.bays.甲位.cups[0].until
  assert.equal(repairPlan(s, '抽甲位0')?.task, '抽杯补奶')
  tick(s, 3.2)
  assert.ok(s.staff.repairMilk && !s.staff.hands[1].lid)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '取餐复秤', 1)
  tick(s, 10)
  assert.equal(s.kitchen.milk, before - 130)
  const cup = s.bays.甲位.cups.find((c) => c.label.n === 3)
  assert.equal(cup.milk, 130)
  assert.equal(cup.shakes, 4)
  assert.equal(cup.until, date)
  assert.equal(s.staff.repairMilk, undefined)
  assert.equal(s.ledger.milkRepairs, 1)
  assert.equal(s.ledger.iceRepairs, undefined)
  assert.equal(s.ledger.pearlRepairs, undefined)
  assert.equal(s.ledger.replacedLids, 1)
  assert.equal(s.ledger.flows.杯材, control.ledger.flows.杯材 - 5)
  assert.deepEqual(s.ledger.weighing, { count: 5, held: 1 })
  tick(s, 31)
  assert.equal(s.served, 4)
  assert.equal(s.ledger.flows.售茶, 3000)
})

test('未封、未摇、污染、错签、已撤单和过期的样杯不能教，复习不再记新课', () => {
  for (const change of [
    (c) => (c.lid = false),
    (c) => (c.shakes = 3),
    (c) => (c.tainted = true),
    (c) => (c.sugar = 1),
    (c) => (c.until = 1),
    (c) => (c.label.void = true),
    (c) => (c.label.n = 3),
    (c, s) => (s.clean.hands[1] = true),
    (c, s) => s.book.queue.splice(1),
    (c, s) => (s.staff.active = false),
  ]) {
    const s = milkClass()
    change(s.hands[1], s)
    act(s, '取餐复秤', 1)
    assert.equal(s.milkLesson, undefined, String(change))
    assert.ok(!s.staff.fixIce)
  }
  const s = milkClass()
  act(s, '取餐复秤', 1)
  const lesson = s.milkLesson
  act(s, '取餐复秤', 1)
  assert.equal(s.milkLesson, lesson)
  assert.equal(lesson.cup, 4)
  assert.equal(s.ledger.milkLesson, true)
})

test('秤差同为130克也可能缺茶，未派奶糖、临期、余奶不足、错料都不能抽杯', () => {
  for (const change of [
    (s) => (s.staff.dairy = false),
    (s) => (s.staff.fixIce = false),
    (s) => (s.kitchen.milkUntil = 65),
    (s) => (s.kitchen.milk = 100),
    (s, c) => Object.assign(c, { tea: c.tea - 130, milk: 130 }),
    (s, c) => c.sugar++,
    (s, c) => (c.tainted = true),
    (s) => (s.bays.甲位.readings[0].grams += 60),
  ]) {
    const s = milkBag()
    change(s, s.bays.甲位.cups[0])
    assert.equal(repairPlan(s, '抽甲位0'), undefined, String(change))
    tick(s, 12)
    assert.equal(s.bays.甲位.cups.length, 4)
    assert.equal(s.ledger.replacedLids, undefined)
  }
})

test('抽杯后搭档取走余奶，阿满在开盖前让出杯子', () => {
  const s = room(milkBag())
  s.kitchen.milk = 130
  s.partner.hands[0] = { tea: 220 }
  s.positions[1] = { x: 0.86, z: 1.7, yaw: Math.PI }
  tick(s, 1.7)
  assert.ok(s.staff.repairMilk)
  command(s, 1, { id: '鲜奶', h: 0 })
  assert.equal(s.partner.hands[0].dose.to, 130)
  tick(s, 1)
  assert.equal(s.partner.hands[0].milk, 130)
  assert.equal(s.kitchen.milk, 0)
  tick(s, 10)
  assert.equal(s.ledger.replacedLids, undefined)
  assert.ok(
    [...s.slots, ...s.staff.hands].some((c) => c?.label?.n === 3 && c.lid),
  )
  assert.equal(s.ledger.milkRepairs, undefined)
})

test('迟到的右手教样杯不能在空手时变成复秤派工', () => {
  const s = room(milkClass())
  s.positions[0].x = 3.47
  const id = '取餐复秤'
  const rackPass = rackIntent(s, id, 1)
  act(s, '甲位', 1)
  assert.match(command(s, 0, { id, h: 1, rackPass }), /有变化/)
  assert.ok(!s.staff.fixIce && !s.milkLesson)
})

test('次日续聘仍认识一份奶，没把教样杯再记到新班上', () => {
  const s = milkBag()
  const saved = structuredClone(s.milkLesson)
  // Isolate the shift transition from the cleanup route.
  s.phase = 'closed'
  s.staff = null
  s.money = 100
  act(s, '次日', 0)
  act(s, '请店员', 0)
  assert.equal(s.day, 2)
  assert.deepEqual(s.milkLesson, saved)
  assert.equal(s.ledger.milkLesson, undefined)
  assert.equal(s.ledger.flows.工资, -2400)
})
