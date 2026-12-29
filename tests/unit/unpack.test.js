import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deliveredShop, openingShop, act, tick } from '../../src/shop.js'
import { packSave, unpackSave } from '../../src/saves.js'
import { room, command } from '../../src/coop.js'
import { guide } from '../../src/guide.js'
test('拿册能撕条，挂好才能抬箱，读档和隔夜不复原包装', () => {
  const s = deliveredShop(1)
  assert.match(guide(s)[1], /撕封条/)
  act(s, '前台夹', 0)
  act(s, '烧水机', 1)
  assert.equal(guide(s)[0], '前台夹')
  assert.match(act(s, '烧水机', 1), /两只手/)
  const next = unpackSave(packSave(s))
  act(next, '前台夹', 0)
  act(next, '烧水机', 1)
  assert.equal(next.boiler.on, false)
  act(next, '烧水机', 0)
  tick(next, 4.1)
  assert.equal(next.boiler.litres, 2)
  act(next, '珍珠锅', 1)
  assert.equal(next.kitchen.pot.stage, 'empty')
  act(next, '烧水机', 0)
  next.phase = 'closed'
  act(next, '次日', 0)
  assert.equal(next.day, 2)
  assert.deepEqual(next.cartons, { 烧水机: 0, 珍珠锅: 1 })
  const old = unpackSave(packSave(openingShop(9)))
  act(old, '烧水机', 0)
  assert.ok(old.boiler.on)
})
test('搭档同一瞬间拆箱，迟到的抬箱指令不能开机', () => {
  const s = room(deliveredShop(2))
  for (const stage of [2, 1]) {
    const tap = { id: '烧水机', h: 0, cartonStage: stage }
    command(s, 0, tap)
    assert.match(command(s, 1, tap), /搭档/)
    assert.equal(s.cartons.烧水机, stage - 1)
    assert.equal(s.boiler.on, false)
  }
})

test('设备包装只回收一次，取纸板的手沾脏，归架后能和瓜箱一起交', () => {
  const s = deliveredShop(2)
  for (const id of ['烧水机', '珍珠锅']) {
    const paper = id + '纸板'
    assert.match(act(s, paper, 0), /没有/)
    act(s, id, 0)
    act(s, id, 1)
    act(s, paper, 1)
    assert.equal(s.clean.hands[0], false)
    assert.equal(s.clean.hands[1], true)
    assert.equal(s.hands[1].count, 1)
    assert.match(act(s, paper, 0), /没有/)
    act(s, '旧纸板', 1)
  }
  assert.equal(s.supply.flats, 2)
  act(s, '旧纸板', 1)
  act(s, '收货', 1)
  assert.equal(s.ledger.flows.纸板回收, 40)
})
test('拿着空杯到半开的箱前，指路到能寄放的台面', () => {
  const s = deliveredShop(3)
  act(s, '取杯', 0)
  act(s, '烧水机', 1)
  const [pad] = guide(s)
  assert.equal(typeof pad, 'number')
  act(s, pad, 0)
  assert.deepEqual(s.hands, [null, null])
  act(s, guide(s)[0], 0)
  assert.equal(s.cartons.烧水机, 0)
})
