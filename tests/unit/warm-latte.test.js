import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore, act, tick } from '../../src/shop.js'
import {
  heating,
  hotEnough,
  shakeable,
  errorFor,
  warmHint,
  atTemperature,
} from '../../src/drinks.js'
import { mixProgress } from '../../src/mixing.js'
import { guide } from '../../src/guide.js'
import { feedBlock } from '../../src/lid-feed.js'
import { visitorAt } from '../../src/visitors.js'

function prepare() {
  const s = fresh()
  s.tea = 2000
  s.teaDate = 360
  s.book.locals = 3
  assert.equal(visitorAt(s, 3).drink, 'latte')
  for (const id of ['下架melon', '上架warmLatte', '接单开关']) act(s, id, 0)
  tick(s, 27)
  for (const id of ['接单开关', '取杯', '标签机', 1, '茶阀']) act(s, id, 0)
  tick(s, 3)
  act(s, '茶阀', 0)
  const c = s.slots[1]
  assert.equal(c.label.drink, 'warmLatte')
  assert.equal(c.label.ice, false)
  assert.equal(c.label.sugar, 1)
  assert.equal(heating(c, s.time), false)
  act(s, 1, 0)
  act(s, '鲜奶', 1)
  act(s, '鲜奶', 0)
  assert.equal(heating(c, s.time), false)
  act(s, '糖泵', 0)
  act(s, 1, 0)
  return s
}
test('暖奶茶占用阀下八秒，旋杯中读档，压盖后不摇，冷却揭盖复温仍按原茶期', () => {
  let s = prepare()
  assert.match(feedBlock(s, s.slots[1]), /升温/)
  tick(s, 1.5)
  s = restore(JSON.parse(JSON.stringify(s)))
  const c = s.slots[1]
  assert.equal(mixProgress(c, s.time), 0.5)
  assert.match(warmHint(c, s.time, true), /旋杯/)
  tick(s, 1.5)
  assert.equal(mixProgress(c, s.time), 1)
  assert.equal(hotEnough(c, s.time), false)
  tick(s, 5)
  assert.ok(atTemperature(c, s.time))
  assert.equal(feedBlock(s, c), undefined)
  act(s, 1, 0)
  act(s, '封杯', 0)
  assert.equal(shakeable(c, s.time), false)
  assert.equal(errorFor(c, c.label, s.time), '')
  assert.equal(guide(s)[0], '出餐')
  tick(s, 60)
  assert.match(guide(s)[1], /揭盖/)
  act(s, '揭盖', 0)
  act(s, 1, 0)
  tick(s, 4.8)
  assert.equal(c.until, 360)
  assert.ok(atTemperature(c, s.time))
  act(s, 1, 0)
  act(s, '封杯', 0)
  act(s, '出餐', 0)
  assert.equal(s.served, 1)
  assert.equal(s.ledger.flows.售茶, 1000)
  assert.equal(s.ledger.replacedLids, 1)
})
test('暖奶缺料、错糖、加冰或过期不升温，旧店不自动上架新品', () => {
  const s = prepare()
  const c = s.slots[1]
  for (const wrong of [
    { sugar: 2 },
    { milk: 0 },
    { ice: true },
    { label: { ...c.label, void: true } },
    { until: s.time },
  ]) {
    assert.equal(heating({ ...c, ...wrong }, s.time), false)
  }
  delete s.book.off.warmLatte
  assert.equal(restore(s).book.off.warmLatte, true)
})
test('全糖先加奶糖再接茶，定量阀只补茶量，余温和混合度不受帧长影响', () => {
  const s = fresh()
  s.tea = 2000
  s.teaDate = 600
  s.book.locals = 3
  for (const id of ['下架melon', '上架warmLatte', '接单开关']) act(s, id, 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  o.sugar = 2
  for (const id of ['取杯', '标签机']) act(s, id, 0)
  s.hands[0].label.sugar = 2
  assert.equal(guide(s)[0], '鲜奶')
  act(s, '鲜奶', 1)
  act(s, '鲜奶', 0)
  const milkEnd = s.kitchen.milkUntil
  for (let i = 0; i < 2; i++) {
    assert.equal(guide(s)[0], '糖泵')
    act(s, '糖泵', 0)
  }
  assert.equal(guide(s)[0], 1)
  act(s, 1, 0)
  s.auto = true
  act(s, '茶阀', 0)
  const fine = restore(structuredClone(s))
  tick(s, 4.5)
  for (let i = 0; i < 90; i++) tick(fine, 0.05)
  for (const shop of [s, fine]) {
    const c = shop.slots[1]
    assert.equal(shop.open, false)
    assert.ok(Math.abs(c.tea - 240) < 1e-6)
    assert.ok(Math.abs(c.heatMix - 0.5) < 1e-6)
    assert.equal(c.until, milkEnd)
    tick(shop, 6.5)
    assert.equal(errorFor(c, c.label, shop.time), '')
    assert.equal(c.until, milkEnd)
  }
})

test('杯垫不能带杯安装，两席只扣一次，次日仍能用', () => {
  const s = room()
  s.money = 37
  const buy = (seat) => command(s, seat, { id: '双热垫', h: 0 })
  buy(1)
  assert.ok(!s.wings)
  s.money = 68
  s.slots[2] = cup()
  buy(0)
  assert.ok(!s.wings)
  s.slots[2] = null
  buy(1)
  assert.ok(s.wings)
  buy(0)
  assert.equal(s.money, 30)
  assert.equal(s.ledger.flows.设备, -3800)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.ok(s.wings)
})
test('两侧独立混奶，阀下同时接茶，移杯、封盖、脏杯和读档保持原期限', () => {
  let s = prepare()
  s.money = 68
  act(s, '计件器', 0)
  act(s, '双热垫', 0)
  const a = s.slots[1]
  act(s, 1, 0)
  act(s, 0, 0)
  assert.equal(s.slots[0], a)
  s.slots[2] = structuredClone(a)
  s.slots[1] = cup()
  act(s, '茶阀', 0)
  tick(s, 1.5)
  assert.equal(s.slots[1].tea, 120)
  assert.equal(mixProgress(a, s.time), 0.5)
  assert.equal(mixProgress(s.slots[2], s.time), 0.5)
  act(s, '茶阀', 0)
  s = restore(structuredClone(s))
  s.slots[2].tainted = true
  tick(s, 6.5)
  assert.ok(atTemperature(s.slots[0], s.time))
  assert.ok(!hotEnough(s.slots[2], s.time))
  assert.equal(s.slots[2].heatMix, 0.5)
  act(s, 0, 0)
  act(s, '封杯', 0)
  act(s, 0, 0)
  const c = s.slots[0]
  assert.ok(c.lid)
  const end = c.coolAt
  tick(s, 10)
  assert.equal(c.coolAt, end)
  assert.deepEqual(s.ledger.machineLog.rows.双热垫, { touched: 2, sold: 0 })
  act(s, 0, 0)
  act(s, '出餐', 0)
  assert.deepEqual(s.ledger.machineLog.rows.双热垫, { touched: 2, sold: 1 })
  assert.equal(c.until, a.until)
})
