import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { heatWater } from '../../src/simulate-prep.js'
import { pearlPlan } from '../../src/pearl-plan.js'
import { pearlDeadline, ladleTime } from '../../src/drinks.js'
import { comparePot } from '../../tools/sim/simulate-pearl-lift.mjs'
import { previousShift } from '../../tools/sim/simulate-pressure.mjs'

test('提篮装在搅拌器上，主机复核手、位置、余额和双人重复购买', () => {
  const s = room()
  const buy = (seat = 0) => command(s, seat, { id: '珍珠提篮器', h: 0 })
  s.money = 77
  s.positions[0].x = 1.62
  s.positions[1].x = 1.62
  assert.match(buy(), /先装/)
  act(s, '珍珠搅拌器', 0)
  assert.match(buy(), /还差/)
  s.money = 32.3
  s.positions[0].x = -4
  buy()
  assert.equal(s.money, 32.3)
  s.positions[0].x = 1.62
  act(s, '取杯', 0)
  buy()
  assert.equal(s.money, 32)
  buy(1)
  assert.equal(s.money, 0)
  s.money = 32
  buy(1)
  assert.equal(s.money, 32)
  assert.equal(s.ledger.flows.设备, -7800)
})
for (const half of [true, false])
  test(
    '自动提篮不缩短煮焖沥水时间，跨帧与存档一致 ' + (half ? '半锅' : '整锅'),
    () => {
      let s = fresh()
      s.money = 120
      heatWater(s, 2)
      for (const id of [
        '珍珠搅拌器',
        '珍珠提篮器',
        ...(half ? ['珍珠份量'] : []),
        '珍珠锅',
      ])
        act(s, id, 0)
      const t = structuredClone(s)
      const deadline = pearlDeadline(s.kitchen.pot)
      tick(s, 17.99)
      assert.equal(s.kitchen.pot.stage, 'rest')
      tick(s, 0.31)
      assert.equal(s.kitchen.pot.stage, 'straining')
      s = restore(JSON.parse(JSON.stringify(s)))
      tick(s, (half ? 1.2 : 1.8) - 0.31)
      assert.equal(s.kitchen.pot.stage, 'straining')
      tick(s, 0.31)
      assert.equal(s.kitchen.pot.folds, 1)
      tick(s, 0.18)
      tick(t, 18 + (half ? 1.2 : 1.8) + 0.48)
      assert.deepEqual(s.kitchen.pot, t.kitchen.pot)
      assert.equal(s.kitchen.pot.stage, 'ready')
      assert.equal(pearlDeadline(s.kitchen.pot), deadline)
      tick(s, 241)
      assert.equal(s.kitchen.pot.stage, 'expired')
      for (const id of ['清锅', '烧水机', '打烊', '次日']) act(s, id, 0)
      assert.equal(s.day, 2)
      assert.ok(s.pearlLift)
    },
  )
test('四杯在前时不抢煮，剩三杯才分装两勺旧料，清锅后只续半锅', () => {
  const s = fresh()
  s.money = 140
  heatWater(s, 3)
  for (const id of ['珍珠搅拌器', '珍珠提篮器', '装备料屏', '接单开关'])
    act(s, id, 0)
  s.book.queue = [
    { id: 1, left: 4, due: 100 },
    { id: 2, left: 4, due: 300 },
  ]
  s.printer.roll = Array.from({ length: 4 }, (_, n) => ({
    id: 2,
    n: n + 1,
    drink: 'boba',
  }))
  s.kitchen.pot = { stage: 'ready', left: 2, end: 0 }
  assert.equal(pearlPlan(s), undefined)
  s.book.queue[0].left--
  assert.equal(pearlPlan(s)[0], '珍珠盒')
  act(s, '回订单', 0)
  assert.equal(pearlPlan(s), undefined)
  act(s, '固定合算', 0)
  act(s, '看余签', 0)
  for (let i = 0; i < 2; i++) {
    assert.equal(pearlPlan(s)[0], '珍珠盒')
    act(s, '珍珠盒', 0)
    tick(s, ladleTime + 0.01)
  }
  for (const id of ['清锅', '珍珠份量', '珍珠锅']) {
    assert.equal(pearlPlan(s)[0], id)
    act(s, id, 0)
  }
  tick(s, 20)
  assert.equal(s.kitchen.tray.left, 2)
  assert.equal(s.kitchen.pot.left, 3)
  assert.equal(pearlPlan(s), undefined)
  assert.ok(pearlDeadline(s.kitchen.tray) < pearlDeadline(s.kitchen.pot))
})
test('三条同班路线从开早到结账，自动提篮免手动提篮，备料改变弃料', () => {
  const previous = previousShift()
  const [manual, stir, lift] = comparePot(previous)
  assert.equal(lift.installed, true)
  assert.equal(lift.lifts, 0)
  assert.equal(stir.lifts, 3)
  assert.equal(lift.ready, 3)
  assert.equal(lift.waste, manual.waste)
  assert.ok(lift.wait < manual.wait)
  assert.equal(lift.missed, 0)
  const [rush, , auto] = comparePot(previous, -2)
  assert.ok(rush.missed > 0)
  assert.equal(auto.missed, 0)
  assert.ok(auto.waste < rush.waste)
  assert.equal(auto.waste, 0)
  assert.equal(auto.batches, 3)
})
