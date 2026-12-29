import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick } from '../../src/shop.js'
import { moveStation } from '../../src/layout.js'
import { packSave, unpackSave } from '../../src/saves.js'
import { rackHint, cupDockHint } from '../../src/cup-stock.js'
import { fourRush } from '../../tools/sim/simulate-four-bookings.mjs'

function runner() {
  const s = fresh()
  s.money = 100
  s.ledger.opening = 10000
  act(s, '订杯', 0)
  tick(s, 18)
  act(s, '请备料员', 0)
  act(s, '店员补杯', 0)
  return s
}
function pick(s) {
  for (let i = 0; i < 60 && !s.prepper.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.prepper.hands[0]?.tool, '整包杯')
  assert.equal(s.cupDock.packs, 2)
}
test('小禾手中整包占位，查货不改玩家手，存档恢复后暂停仍送完', () => {
  let s = runner()
  pick(s)
  for (let i = 0; i < 8; i++) {
    rackHint(s)
    cupDockHint(s)
  }
  assert.deepEqual(s.hands, [null, null])
  act(s, '收杯', 0)
  assert.equal(s.hands[0], null)
  s = unpackSave(packSave(s))
  act(s, '请备料员', 0)
  tick(s, 6)
  assert.equal(s.cupStock, 10)
  assert.equal(s.prepper.cupLoads, 1)
  assert.equal(s.prepper.hands[0], null)
  assert.equal(s.prepper.active, false)
})
test('搬台期间不隔空补，放到后台后走到新位置装架', () => {
  const s = runner()
  pick(s)
  moveStation(s, '取杯')
  tick(s, 2)
  assert.equal(s.cupStock, undefined)
  assert.equal(s.prepper.hands[0].count, 10)
  moveStation(s, '后台')
  assert.equal(s.layout.取杯, '后台')
  for (let i = 0; i < 100 && !s.cupStock; i++) tick(s, 0.1)
  assert.equal(s.cupStock, 10)
  assert.ok(Math.abs(s.prepper.x - 2.27) < 0.42)
  assert.ok(s.prepper.z > 2)
})
test('双列玩家和小禾各搬一包，五连杯未用完时不抢退架位', () => {
  const s = runner()
  act(s, '双列杯架', 0)
  pick(s)
  act(s, '收杯', 1)
  act(s, '取杯', 1)
  tick(s, 6)
  assert.equal(s.cupStock, 20)
  act(s, '五连杯', 0)
  act(s, '五连杯', 1)
  tick(s, 5)
  assert.equal(s.cupDock.packs, 1)
  act(s, '五连杯', 0)
  act(s, '五连杯', 1)
  assert.equal(s.cupStock, 20)
  for (let h = 0; h < 2; h++) {
    act(s, '五连杯', h)
    for (let j = 0; j < 5; j++) act(s, 3 + 5 * h + j, h)
  }
  tick(s, 6)
  assert.equal(s.cupStock, 20)
  assert.equal(s.cupDock.packs, 0)
  assert.equal(s.prepper.cupLoads, 2)
  assert.equal(s.ledger.flows.杯材, -630)
})
test('四批十六杯，小禾开早和营业各送一包，阿满装袋，杯材只记采购', () => {
  for (const reach of [0, 0.3, 0.55, 0.72]) {
    const { s } = fourRush('shared', reach, undefined, 'runner')
    assert.equal(s.prepper.cupLoads, 2)
    assert.equal(s.staff.packed, 16)
    assert.equal(s.cupStock, 4)
    assert.equal(s.cupDock.packs, 1)
    assert.equal(s.ledger.flows.杯材, -630)
    assert.equal(s.ledger.flows.工资, -4800)
    assert.equal(s.ledger.flows.售茶, 14400)
  }
})
test('玩家挡在杯架前，小禾拿稳等让路，离开后才装架', () => {
  const s = runner()
  pick(s)
  tick(s, 5, { x: -1.78, z: 1.12 })
  assert.equal(s.cupStock, undefined)
  assert.equal(s.prepper.task, '借过一下！')
  assert.equal(s.prepper.hands[0].count, 10)
  tick(s, 4, { x: 0, z: 1.54 })
  assert.equal(s.cupStock, 10)
  assert.equal(s.cupDock.packs, 2)
})
test('双列一次搬两包，双手读档、撤派后逐手装架，未放完不能打烊', () => {
  let s = runner()
  act(s, '双列杯架', 0)
  pick(s)
  for (let i = 0; i < 10 && !s.prepper.hands[1]; i++) tick(s, 0.1)
  assert.equal(s.prepper.hands[1]?.tool, '整包杯')
  assert.equal(s.cupDock.packs, 1)
  s = unpackSave(packSave(s))
  act(s, '店员补杯', 0)
  act(s, '收杯', 1)
  assert.equal(s.hands[1], null)
  for (let i = 0; i < 50 && !s.cupStock; i++) tick(s, 0.1)
  assert.equal(s.cupStock, 10)
  assert.equal(s.prepper.hands[1], null)
  assert.equal(s.prepper.hands[0]?.count, 10)
  act(s, '打烊', 0)
  assert.notEqual(s.phase, 'closed')
  tick(s, 3)
  assert.equal(s.prepper.doublePacks, 1)
  assert.equal(s.cupStock, 20)
  assert.equal(s.ledger.flows.杯材, -630)
  act(s, '打烊', 0)
  assert.equal(s.history[0].cupSupply.doubles, 1)
})
test('第一包到手后立即撤派，只送手里的十只', () => {
  const s = runner()
  act(s, '双列杯架', 0)
  pick(s)
  act(s, '店员补杯', 0)
  tick(s, 6)
  assert.equal(s.cupStock, 10)
  assert.equal(s.cupDock.packs, 2)
  assert.equal(s.prepper.doublePacks, undefined)
})
