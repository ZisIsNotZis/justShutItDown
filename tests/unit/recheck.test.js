import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { iceRepair, staffAlert } from '../../src/staff.js'
import { guide } from '../../src/guide.js'
import { moveStation } from '../../src/layout.js'
import { officeBag, run } from '../../tools/recheck.mjs'
import { staffSpace } from '../../src/staff-space.js'

function start() {
  const s = officeBag()
  act(s, '取餐复秤', 1)
  return s
}
function until(s, predicate) {
  for (let i = 0; i < 150 && !predicate(s.staff); i++) tick(s, 0.1)
  assert.ok(predicate(s.staff), s.staff.task)
}
test('百杯甲位第二杯漏冰，未派工时乙位独立完成96杯；派工后抽杯读档，25袋全收', () => {
  const control = run(false),
    trial = run(true)
  assert.equal(control.s.served, 96)
  assert.equal(control.s.bays.甲位.cups.length, 4)
  assert.equal(control.s.ledger.flows.售茶, 67200)
  assert.equal(control.s.ledger.replacedLids, undefined)
  const { s, recovered } = trial
  assert.ok(recovered)
  assert.equal(s.served, 100)
  assert.equal(s.ledger.flows.售茶, 70000)
  assert.equal(s.ledger.flows.杯材, -3005)
  assert.equal(s.ledger.flows.打包袋, -625)
  assert.equal(Object.values(s.ledger.groups)[0].bags, 25)
  assert.equal(s.ledger.errors, 0)
  assert.deepEqual(s.ledger.weighing, { count: 101, held: 1 })
  assert.equal(s.ledger.iceRepairs, 1)
})
test('走到袋口再取，抽杯后暂停派工，仍按封杯台新位置补冰装回', () => {
  let s = start()
  act(s, '制冰机', 0)
  act(s, '加冰', 0)
  until(s, (w) => w.task === '抽杯补冰' && w.progress === 2)
  assert.match(guide(s)[1], /阿满/)
  assert.ok(staffSpace(s).some((p) => p.armLane))
  assert.equal(s.bays.甲位.cups.length, 4)
  tick(s, 0.1)
  assert.equal(s.staff.hands[1].label.n, 2)
  assert.equal(s.bays.甲位.cups.length, 3)
  act(s, '取餐复秤', 1)
  moveStation(s, '封杯')
  tick(s, 2)
  assert.equal(s.staff.hands[1].lid, true)
  assert.equal(s.ledger.replacedLids, undefined)
  s = restore(JSON.parse(JSON.stringify(s)))
  moveStation(s, '后台')
  until(s, (w) => w.task === '揭盖' && w.progress)
  assert.equal(s.staff.back, true)
  const before = s.ice.bin
  until(s, (w) => w.packed === 1)
  assert.equal(s.ice.bin, before - 1)
  assert.equal(s.bays.甲位.cups.at(-1).label.n, 2)
  assert.equal(s.ledger.replacedLids, 1)
  tick(s, 3)
  assert.equal(s.served, 4)
})
test('玩家先抽走，阿满不重复扣盖、不把邻杯当漏冰杯', () => {
  const s = start()
  until(s, (w) => w.task === '抽杯补冰' && w.progress === 2)
  act(s, '抽甲位1', 0)
  tick(s, 10)
  assert.equal(s.hands[0].label.n, 2)
  assert.equal(s.staff.repairBay, undefined)
  assert.equal(s.ledger.replacedLids, undefined)
  assert.deepEqual(
    s.bays.甲位.cups.map((c) => c.label.n),
    [1, 3, 4],
  )
})
test('堵住橙盖、缺冰和脏手均不隔空抽杯，通道恢复可接续', () => {
  const s = start()
  tick(s, 3, { x: 3.584, z: 0.91 })
  assert.equal(s.bays.甲位.cups.length, 4)
  assert.match(staffAlert(s), /让一下/)
  s.staff.dirty[1] = true
  assert.equal(iceRepair(s, '抽甲位1'), undefined)
  s.staff.dirty[1] = false
  s.ice.bin = s.ice.reserve = 0
  s.ice.remaining = 30
  tick(s, 4)
  assert.equal(s.bays.甲位.cups.length, 4)
  assert.match(staffAlert(s), /轻60g/)
  s.ice.reserve = 2
  tick(s, 24)
  assert.equal(s.served, 4)
})
test('同样轻60克但有冰少茶，或同时多糖，秤报警也不能乱开盖', () => {
  for (const tea of [240, 300]) {
    const s = start()
    act(s, '抽甲位1', 0)
    const c = s.hands[0]
    c.tea = tea
    if (tea === 240) c.ice = true
    else c.sugar = 1
    act(s, '甲位', 0)
    tick(s, 10)
    assert.match(staffAlert(s), /你来查/)
    assert.equal(s.ledger.replacedLids, undefined)
    assert.equal(s.bays.甲位.cups.length, 4)
  }
})

import { fullPocket, shortPearls } from '../../tools/pearl-recheck.mjs'
import { repairPlan } from '../../src/staff.js'
test('教过的单双份按缺口补珠，原签复秤，第一勺后读档继续交齐四杯', () => {
  for (const [double, partial] of [
    [false, false],
    [true, true],
    [true, false],
  ]) {
    const s = shortPearls(double, partial)
    const before = s.kitchen.pot.left
    const need = double && !partial ? 2 : 1
    assert.equal(repairPlan(s, '抽甲位0').task, '抽杯补珠')
    tick(s, 15)
    assert.equal(s.ledger.pearlRepairs, 1)
    assert.equal(s.ledger.iceRepairs, undefined)
    assert.equal(s.kitchen.pot.left, before - need)
    assert.equal(s.bays.甲位.readings[0].held, false)
    assert.equal(s.bays.甲位.cups[0].shakes, 4)
    assert.equal(s.staff.repairPearls, undefined)
  }
  let s = fullPocket()
  until(s, (w) => w.hands[1]?.pearls === 1)
  assert.equal(s.bays.甲位.cups.length, 3)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '取餐复秤', 1)
  tick(s, 46)
  assert.equal(s.served, 4)
  assert.equal(s.ledger.flows.售茶, 3300)
  assert.equal(s.ledger.pearlRepairs, 1)
  assert.equal(s.ledger.replacedLids, 1)
  assert.equal(s.kitchen.pot.left, 2)
  assert.deepEqual(s.ledger.weighing, { count: 5, held: 1 })
})
test('缺教学、停派、错料、换锅、同批不足、临期或勺被占用均不抽珠杯', () => {
  for (const invalidate of [
    (s) => delete s.pearlLessons,
    (s) => (s.staff.portionDuty = false),
    (s) => (s.hands[1] = { tool: '珍珠勺' }),
    (s) => s.bays.甲位.cups[0].sugar++,
    (s) => s.kitchen.pot.end++,
    (s) => (s.kitchen.pot.left = 0),
    (s) => (s.book.queue[1].pickupAt = 300),
    (s) => (s.bays.甲位.cups[0].tainted = true),
    (s) => (s.bays.甲位.readings[0].grams -= 45),
  ]) {
    const s = shortPearls(true, true)
    invalidate(s)
    assert.equal(repairPlan(s, '抽甲位0'), undefined, String(invalidate))
    tick(s, 5)
    assert.equal(s.bays.甲位.cups.length, 1)
    assert.equal(s.ledger.replacedLids, undefined)
  }
})
test('搭档在抽杯后拿完余珠，员工在揭盖前复查，不扣新盖', () => {
  const s = shortPearls()
  until(s, (w) => w.repairPearls)
  s.kitchen.pot.left = 0
  tick(s, 8)
  assert.equal(s.ledger.replacedLids, undefined)
  assert.equal(s.ledger.pearlRepairs, undefined)
  assert.ok(
    [...s.slots, ...s.staff.hands].some((c) => c?.label?.n === 3 && c.lid),
  )
})
test('复秤报警能区分缺原批与借走珍珠勺，归还后恢复', () => {
  const s = shortPearls(true, true)
  const end = s.kitchen.pot.end
  s.kitchen.pot.end++
  assert.match(staffAlert(s), /别混批/)
  s.kitchen.pot.end = end
  s.hands[0] = { tool: '珍珠勺' }
  assert.match(staffAlert(s), /分装勺在用/)
  s.hands[0] = null
  tick(s, 14)
  assert.equal(s.ledger.pearlRepairs, 1)
})
