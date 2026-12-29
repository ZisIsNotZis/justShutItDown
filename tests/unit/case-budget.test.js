import { test } from 'node:test'
import assert from 'node:assert/strict'
import { financed } from '../../tools/sim/simulate-finance.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { caseBalance } from '../../src/case-budget.js'
import { staffAlert } from '../../src/staff.js'
import { festivalMorning } from '../../tools/sim/simulate-festival.mjs'
import { teamWeek } from '../../tools/sim/simulate-team.mjs'

test('预收后买锤，保留余额暂停代订，人工仍可下单，解除后只扣一次', () => {
  for (const manual of [true, false]) {
    let s = financed(true).preview
    act(s, '五杯锤', 0)
    act(s, '店员补杯', 1)
    act(s, '代订留款', 0)
    assert.equal(caseBalance(s), -10124)
    tick(s, 10)
    s = restore(JSON.parse(JSON.stringify(s)))
    assert.match(staffAlert(s, s.prepper), /整件订杯/)
    assert.equal(s.cupDock?.packs, undefined)
    if (manual) act(s, '订杯', 0)
    act(s, '代订留款', 1)
    tick(s, 8)
    assert.equal(s.money, 101.1)
    assert.equal(s.ledger.caseOrders?.cups, manual ? undefined : 630)
    assert.equal(s.cupDock.packs, 3)
  }
})
test('阿满走到一半改变留款安排，余额刚好才付，散袋不受限制', () => {
  const s = festivalMorning()
  for (const [id, h] of [
    ['撑袋架', 0],
    ['请店员', 0],
    ['撑袋架', 1],
    ['接单开关', 0],
    ['接单开关', 0],
    ['订袋', 1],
  ])
    act(s, id, h)
  s.money = 10.99
  tick(s, 0.2)
  assert.equal(s.staff.task, '订打包袋')
  act(s, '代订留款', 0)
  tick(s, 8)
  assert.ok(!s.ledger.caseOrders)
  s.money = 11
  tick(s, 8)
  assert.equal(s.ledger.caseOrders.bags, 300)
  assert.equal(s.money, 8)
})
test('第七至十四天续聘、收奶和代订，团单优先路线连续收班', () => {
  const rows = teamWeek(2)
  assert.equal(rows.length, 8)
  assert.ok(rows.every((r) => !r.errors && !r.missed && r.served >= 100))
})
