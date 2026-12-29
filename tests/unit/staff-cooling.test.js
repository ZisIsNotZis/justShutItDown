import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { moveStation } from '../../src/layout.js'
import { coolingLeft } from '../../src/fruit-cooling.js'
import { coolingStatus } from '../../src/staff-cooling.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function start() {
  const s = fresh()
  prepareFive(s)
  act(s, '请店员', 0)
  assert.match(act(s, '店员保冷', 0), /阿满/)
  return s
}
function collect(s) {
  for (let i = 0; i < 130 && !s.staff.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[0]?.tool, '冰桶')
  assert.equal(s.staff.hands[0].count, 4)
  assert.equal(s.ice.reserve, 20)
  return reload(s)
}
test('瓜台派工跑一次，员工提冰读档后跟搬过的台，补冰分工不变', () => {
  let s = start()
  s.money = 100
  act(s, '动线屏', 0)
  act(s, '店员补冰', 1)
  s = collect(s)
  moveStation(s, '加瓜')
  tick(s, 1)
  assert.equal(coolingLeft(s), 0)
  moveStation(s, '后台')
  for (let i = 0; i < 100 && !s.ledger.staffFruitIce; i++) tick(s, 0.1)
  assert.ok(Math.abs(s.staff.x - 2.27) < 0.2)
  assert.ok(s.staff.z > 2)
  assert.equal(s.ledger.staffFruitIce, 4)
  assert.equal(s.ledger.fruitIce, 4)
  assert.equal(s.staff.forecastIce, true)
  assert.equal(s.staff.iceMoved, undefined)
  assert.ok(s.monitor.current.service.fruitCooling > 0)
  assert.equal(s.monitor.current.service.bucket, 0)
  assert.equal(s.ice.bin, 12)
  assert.ok(coolingLeft(s) > 110)
  assert.equal(s.staff.hands[0], null)
  assert.match(act(s, '店员保冷', 0), /还有冰/)
  tick(s, 150)
  assert.equal(s.ledger.fruitIce, 4)
  assert.equal(coolingLeft(s), 0)
})
test('双人取消不重复派工，玩家抢先提冰或端空瓜台，阿满不白跑第二趟', () => {
  const s = room(start())
  assert.match(command(s, 0, { id: '店员保冷', h: 1 }), /太远/)
  s.positions[0].x = 1.4
  s.positions[1].x = -2.7
  command(s, 1, { id: '保冷冰', h: 1 })
  tick(s, 4)
  assert.match(coolingStatus(s), /冰桶/)
  assert.ok(!s.staff.hands[0])
  command(s, 1, { id: '加瓜', h: 1 })
  tick(s, 12)
  assert.equal(s.ledger.fruitIce, 4)
  assert.equal(s.ledger.staffFruitIce, undefined)
  assert.ok(!s.staff.coolOnce)
  const t = room(collect(start()))
  t.positions[1].x = 1.4
  assert.match(command(t, 1, { id: '店员保冷', h: 1 }), /放回/)
  tick(t, 8)
  assert.equal(t.ice.reserve, 24)
  assert.equal(t.staff.hands[0], null)
  assert.equal(t.ledger.fruitIce, undefined)
  const u = collect(start())
  act(u, '瓜盆', 1)
  tick(u, 8)
  assert.equal(u.melon, 0)
  assert.equal(u.ice.reserve, 24)
  assert.ok(!u.staff.coolOnce)
})
test('临期瓜到点撤单，制冰机补满且前台也满时，多余冰清掉后洗手归位', () => {
  const s = collect(start())
  s.ice.remaining = 0.05
  s.fruitDates.fill(s.time + 0.1)
  tick(s, 18)
  assert.equal(s.staff.hands[0], null)
  assert.equal(s.ledger.wasteIce, 4)
  assert.ok(!s.staff.dirty.some(Boolean))
  assert.equal(s.ledger.fruitIce, undefined)
  assert.equal(s.staff.task, '候单')
})
test('后场不足四份不出发，制冰机补足后接着跑', () => {
  const s = start()
  s.ice.reserve = 2
  assert.match(coolingStatus(s), /四份/)
  tick(s, 5)
  assert.equal(s.staff.hands[0], null)
  assert.equal(s.ice.reserve, 2)
  s.ice.remaining = 0.1
  tick(s, 12)
  assert.equal(s.ice.reserve, 4)
  assert.equal(s.ledger.staffFruitIce, 4)
})
