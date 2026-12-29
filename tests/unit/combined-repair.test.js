import test from 'node:test'
import assert from 'node:assert/strict'
import { act, restore, tick } from '../../src/shop.js'
import { fullPocket } from '../../tools/pearl-recheck.mjs'
import { repairPlan } from '../../src/staff.js'
import { milkBag } from '../../tools/milk-recheck.mjs'
test('普通奶茶漏奶和冰不要求珍珠课，旧档单项记录计入返工杯数', () => {
  const s = milkBag(true, true)
  s.ledger.iceRepairs = 2
  assert.equal(repairPlan(s, '抽甲位0')?.task, '抽杯补奶、冰')
  until(s, () => s.ledger.combinedRepairs)
  assert.equal(s.ledger.repairCups, 3)
  assert.equal(s.ledger.iceRepairs, 3)
  assert.equal(s.ledger.milkRepairs, 1)
})
const all = () => fullPocket(['加冰', '鲜奶'])
function until(s, when) {
  for (let i = 0; i < 360; i++) {
    tick(s, 0.05)
    if (when(s.staff)) return
  }
  assert.fail(s.staff.task)
}
test('双份珍珠加奶冰的补救共用一个新盖。第一勺读档并关闭后续派工，先做完手上的杯', () => {
  for (const omit of [['加冰', '鲜奶'], ['加冰'], ['鲜奶']]) {
    let s = fullPocket(omit)
    const before = s.kitchen.milk
    assert.ok(repairPlan(s, '抽甲位0'))
    until(s, (w) => w.hands[1]?.pearls === 1)
    s = restore(JSON.parse(JSON.stringify(s)))
    act(s, '取餐复秤', 1)
    until(s, (w) => s.ledger.combinedRepairs)
    const c = s.bays.甲位.cups.find((c) => c.label.n === 3)
    assert.equal(c.shakes, 4)
    assert.equal(c.pearls, 2)
    assert.equal(c.milk, 130)
    assert.ok(c.ice)
    assert.equal(s.kitchen.milk, before - (omit.includes('鲜奶') ? 130 : 0))
    assert.equal(s.kitchen.pot.left, 2)
    assert.deepEqual(s.ledger.weighing, { count: 5, held: 1 })
    assert.equal(s.ledger.replacedLids, 1)
    assert.equal(s.ledger.repairCups, 1)
    assert.equal(s.ledger.combinedRepairs, 1)
    assert.equal(s.ledger.pearlRepairs, 1)
    assert.equal(s.ledger.iceRepairs ?? 0, +omit.includes('加冰'))
    assert.equal(s.ledger.milkRepairs ?? 0, +omit.includes('鲜奶'))
    tick(s, 45)
    assert.equal(s.served, 4)
    assert.equal(s.ledger.flows.售茶, 3300)
  }
})
test('少一课、原料不够、读数不符、错糖均不抽。抽完临时断料不揭盖', () => {
  for (const change of [
    (s) => delete s.milkLesson,
    (s) => delete s.pearlLessons,
    (s) => (s.staff.dairy = false),
    (s) => (s.staff.portionDuty = false),
    (s) => s.bays.甲位.cups[0].sugar++,
    (s) => (s.bays.甲位.readings[0].grams += 60),
    (s) => (s.kitchen.pot.left = 1),
    (s) => (s.kitchen.milk = 0),
    (s) => (s.ice.reserve = s.ice.bin = 0),
  ]) {
    const s = all()
    change(s)
    assert.equal(repairPlan(s, '抽甲位0'), undefined, String(change))
  }
  for (const change of [
    (s) => (s.kitchen.pot.left = 0),
    (s) => (s.kitchen.milk = 0),
    (s) => (s.ice.reserve = s.ice.bin = 0),
  ]) {
    const s = all()
    until(s, (w) => w.repairBay)
    change(s)
    tick(s, 2)
    assert.equal(s.ledger.replacedLids, undefined, String(change))
    assert.equal(s.ledger.combinedRepairs, undefined)
  }
})

test('等重错糖仅联读时拦杯，多糖不得揭盖', async () => {
  const { bagLoad, weighAdded, weightText } = await import('../../src/bag-scale.js')
  for (const reader of [false, true]) {
    for (const delta of [-1, 1]) {
      const s = fullPocket(['糖泵'], 2)
      s.syrup.reader = reader
      const bag = s.bays.甲位
      const c = bag.cups[0]
      c.sugar = 1 + delta
      c.tea -= delta * 10
      bag.readings = []
      const r = weighAdded(s, bag, c, bagLoad({ cups: bag.cups.slice(1) }))
      assert.equal(r.grams, r.target)
      assert.equal(r.held, reader)
      if (reader) assert.equal(weightText(r), delta < 0 ? '3号 少糖1泵' : '3号 多糖1泵')
      assert.equal(!!repairPlan(s, '抽甲位0'), reader && delta < 0)
    }
  }
})
test('只补糖不记补冰，四项同补只换一次盖，读档后核对库存和原袋', () => {
  for (const single of [true, false]) {
    let s = single ? fullPocket(['糖泵'], 2) : fullPocket(['糖泵', '鲜奶', '加冰'])
    const left = s.syrup.left
    until(s, w => w.repairSugar)
    s = restore(JSON.parse(JSON.stringify(s)))
    until(s, () => s.ledger.sugarRepairs)
    assert.equal(s.syrup.left, left - 1)
    assert.equal(s.ledger.repairedPumps, 1)
    assert.equal(s.ledger.sugarHolds, 1)
    assert.equal(s.ledger.iceRepairs || 0, +!single)
    assert.equal(s.ledger.combinedRepairs || 0, +!single)
    assert.equal(s.ledger.replacedLids, 1)
    assert.equal(s.bays.甲位.readings.at(-1).held, false)
    tick(s, 45)
    assert.equal(s.served, 4)
  }
})
test('临时断糖保留原盖，未联读的旧读数不追溯', () => {
  const s = fullPocket(['糖泵'], 2)
  const r = s.bays.甲位.readings[0]
  delete r.sugarDelta
  assert.ok(!repairPlan(s, '抽甲位0'))
  r.sugarDelta = -1
  until(s, w => w.repairSugar)
  s.syrup.left = 0
  tick(s, 5)
  assert.ok(!s.ledger.replacedLids)
  assert.ok(!s.ledger.sugarRepairs)
})
