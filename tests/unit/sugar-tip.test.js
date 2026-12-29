import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, operate, tick, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { pair, handover } from '../../tools/mixed-sugar.mjs'
import { tasks } from '../../src/hygiene.js'
import { closingGuide } from '../../src/closing-guide.js'
test('读签两泵收手前不能拔嘴，洗到一半读档，拆下期间手压读签均不扣糖', () => {
  let s = pair()
  operate(s, '读签头', 1)
  act(s, 0, 0)
  assert.match(act(s, '糖泵', 0), /收手/)
  assert.equal(s.hands[0], null)
  tick(s, 1)
  act(s, '糖泵', 0)
  assert.match(act(s, '糖泵', 0), /送到/)
  act(s, '洗糖嘴', 0)
  tick(s, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, 0, 0)
  for (const id of ['读签头', '糖泵']) assert.match(operate(s, id, 0), /冲洗中/)
  assert.ok(tasks(s).includes('等糖嘴冲洗'))
  tick(s, 1)
  assert.equal(s.syrup.left, 18)
  assert.equal(s.ledger.flows.糖浆, -20)
  assert.equal(s.hands[1].sugar, 2)
  assert.equal(s.clean.tip, 'ready')
})
test('同一支糖嘴能跨班交给搭档，空架不能重复领取，脏手和远距不能取', () => {
  let s = room()
  act(s, '取杯', 0)
  act(s, '糖泵', 0)
  act(s, 0, 0)
  assert.equal(closingGuide(s)[0], '糖泵')
  act(s, '糖泵', 0)
  act(s, '洗糖嘴', 0)
  tick(s, 2)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  act(s, '次日', 0)
  s = room(JSON.parse(JSON.stringify(s)))
  const use = (seat, id) => command(s, seat, { id, h: 0 })
  assert.match(use(1, '洗糖嘴'), /太远/)
  for (const p of s.positions) p.x = 2.94
  s.partner.dirty[0] = true
  assert.match(use(1, '洗糖嘴'), /洗手/)
  use(1, '清洗站')
  use(1, '洗糖嘴')
  use(0, '洗糖嘴')
  assert.equal(s.hands[0], null)
  assert.equal(s.partner.hands[0].washed, true)
  assert.match(use(1, '糖泵'), /靠近/)
  s.positions[1].x = 0.21
  use(1, '糖泵')
  assert.equal(s.partner.hands[0], null)
  assert.equal(s.clean.tip, undefined)
  assert.equal(s.syrup.left, 19)
})
test('旧班次开头压过糖也保留残糖，洗净装回读档后不再误判', () => {
  let s = fresh()
  s.kitchen.pumped = 0
  restore(s)
  assert.equal(s.clean.tip, 'dirty')
  for (const id of ['糖泵', '清洗站']) act(s, id, 0)
  tick(s, 2)
  for (const id of ['洗糖嘴', '糖泵']) act(s, id, 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(s.clean.tip, undefined)
})
test('阿满缺糖嘴会叫人，装回后按原签继续', () => {
  const s = handover()
  s.clean.tip = 'ready'
  act(s, '店员奶糖', 1)
  tick(s, 6)
  assert.match(s.staff.task, /糖嘴/)
  assert.equal(s.syrup.left, 20)
  act(s, '洗糖嘴', 1)
  act(s, '糖泵', 1)
  tick(s, 30)
  assert.equal(s.staff.served, 2)
  assert.equal(s.syrup.left, 17)
  assert.equal(s.clean.tip, 'dirty')
})
