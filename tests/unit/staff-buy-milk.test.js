import { room, command } from '../../src/coop.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick } from '../../src/shop.js'
import { milkPurchase, milkLead } from '../../src/milk-stock.js'
import { settlementReserve, showCaseOrders } from '../../src/case-budget.js'
function shift(qty) {
  const s = fresh()
  s.money = 100
  s.dairy.shelf = []
  act(s, '请备料员', 0)
  act(s, '店员备瓜', 0)
  act(s, '店员订奶', 0)
  s.book.queue = [
    { id: 9, qty, left: qty, due: 500, drink: 'latte', sugar: 1, ice: true },
  ]
  return s
}
test('奶缺口扣除大小盒、定量壶、正在出奶的签杯和袋中杯，作废过期仍需补', () => {
  const s = shift(13)
  s.dairy.shelf = [{ small: true, through: s.day }, { through: s.day - 1 }]
  Object.assign(s.kitchen, { milk: 130, milkUntil: 100 })
  s.hands[0] = { tool: '定量奶壶', count: 2, until: 100 }
  const cup = {
    label: { id: 9, n: 1 },
    until: 100,
    milk: 55,
    dose: { field: 'milk', to: 130 },
  }
  assert.equal(milkPurchase(s), '订奶')
  s.slots[1] = cup
  assert.equal(milkPurchase(s), '订小奶')
  s.bays.甲位 = { cups: [{ ...cup, milk: 130 }] }
  cup.label.void = true
  assert.equal(milkPurchase(s), '订奶')
  s.bays.甲位.cups[0].label = { id: 9, n: 2 }
  assert.equal(milkPurchase(s), '订小奶')
  s.bays.甲位.cups[0].until = s.time
  assert.equal(milkPurchase(s), '订奶')
  s.book.queue[0].due = milkLead
  assert.equal(milkPurchase(s), undefined)
})
test('十八杯两批，大盒后补小盒，收货柜装满不再订，金额只入账一次', () => {
  const s = shift(18)
  tick(s, 75)
  assert.equal(s.dairy.shelf.length, 3)
  assert.equal(s.dairy.dock.length, 1)
  assert.ok(s.dairy.dock[0].small)
  assert.equal(s.ledger.caseOrders.milk, 1600)
  assert.equal(s.prepper.outputs[0].tasks.milk, 2)
  assert.equal(s.ledger.flows.鲜奶进货, -1600)
  const log = []
  showCaseOrders(s.ledger.caseOrders, (_, msg) => log.push(msg))
  assert.match(log[0], /小禾订奶.*16/)
})
test('留款后少一分也不赊购，凑齐六元先送小盒，暂停收奶时同步撤掉采购', () => {
  const s = shift(12)
  s.protectCases = true
  s.money = (settlementReserve(s) + 599) / 100
  tick(s, 6)
  assert.equal(s.dairy.eta, null)
  assert.equal(s.prepper.caseHeld, '鲜奶')
  s.money += 0.01
  tick(s, 6)
  assert.equal(s.ledger.caseOrders.milk, 600)
  assert.equal(s.dairy.small, true)
  act(s, '店员收奶', 0)
  assert.equal(s.prepper.milkOrders, false)
  tick(s, 40)
  assert.equal(s.dairy.dock.length, 2)
  assert.equal(s.ledger.flows.鲜奶赊购, undefined)
})
test('真人和小禾争订同一柜，手动先付款后不再下单', () => {
  const s = shift(6)
  tick(s, 0.1)
  act(s, '订奶', 1)
  tick(s, 40)
  assert.equal(s.dairy.shelf.length, 2)
  assert.equal(s.ledger.flows.鲜奶进货, -1000)
  assert.equal(s.ledger.caseOrders?.milk, undefined)
})
test('搭档须走到牌前才可切换，送货中两席都不能重复付款', () => {
  const s = room(shift(12))
  act(s, '店员订奶', 1)
  s.positions[1] = { x: -3, z: 1.5, yaw: Math.PI }
  command(s, 1, { id: '店员订奶', h: 0 })
  assert.equal(s.prepper.milkOrders, false)
  s.positions[1] = { x: 0.205, z: 1.54, yaw: Math.PI }
  command(s, 1, { id: '店员订奶', h: 0 })
  assert.ok(s.prepper.milkOrders)
  tick(s, 7)
  const cash = s.money
  assert.equal(s.ledger.caseOrders.milk, 1000)
  for (const seat of [0, 1]) {
    s.positions[seat] = { x: 0.205 + seat * 0.6, z: 1.54, yaw: Math.PI }
    assert.match(command(s, seat, { id: '订奶', h: 1 }), /配送/)
  }
  assert.equal(s.money, cash)
})
