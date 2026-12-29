import { closingGuide } from '../../src/closing-guide.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
function setup(s = fresh()) {
  s.money = 88
  assert.match(act(s, '杯签感应', 0), /定量阀/)
  act(s, '定量阀', 0)
  act(s, '杯签感应', 0)
  assert.equal(s.money, 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  s.tea = 1500
  s.teaDate = 300
  s.hands[0] = { ...cup(), fruit: true, hits: 4, until: 100 }
  act(s, '标签机', 0)
  return s
}
test('感应放杯跨读档，搭档提前拿走立即停流，放回只补余量', () => {
  let s = setup(room())
  s.positions[0].x = s.positions[1].x = 0
  const use = (seat, id) => command(s, seat, { id, h: 0 })
  use(0, 1)
  tick(s, 1)
  assert.equal(s.slots[1].tea, 80)
  s = restore(JSON.parse(JSON.stringify(s)))
  use(1, 1)
  assert.equal(s.open, false)
  tick(s, 5)
  assert.equal(s.tea, 1420)
  use(1, 1)
  tick(s, 5)
  assert.equal(s.slots[1].tea, 300)
  assert.equal(s.open, false)
  assert.equal(s.tea, 1200)
  assert.equal(s.spill, 0)
  assert.equal(s.valveStop.ok, true)
})
test('未贴签、过期、封口、少锤、错底、满杯或雪线不自启，关闭感应后可手动接茶', () => {
  for (const change of [
    { label: null },
    { until: 1 },
    { lid: true },
    { hits: 3 },
    { fruit: false },
    { milk: 130 },
    { tainted: true },
    { tea: 300 },
    { stale: true },
  ]) {
    const s = setup()
    Object.assign(s.hands[0], change)
    act(s, 1, 0)
    assert.equal(s.open, false, JSON.stringify(change))
  }
  const s = setup()
  s.hands[0].label.drink = s.book.queue[0].drink = 'snow'
  assert.match(act(s, 1, 0), /雪线/)
  act(s, 1, 0)
  act(s, '杯签感应', 1)
  s.hands[0] = cup()
  act(s, 1, 0)
  assert.equal(s.open, false)
  act(s, '茶阀', 0)
  tick(s, 4)
  assert.equal(s.slots[1].tea, 300)
})
test('感应接茶中订单取消或原料到期，长步和分帧都只扣到截止', () => {
  for (const key of ['订单', '原料'])
    for (const frames of [1, 40]) {
      const s = setup()
      if (key === '订单') s.book.queue[0].due = s.time + 1.5
      else s.hands[0].until = s.time + 1.5
      act(s, 1, 0)
      for (let i = 0; i < frames; i++) tick(s, 4 / frames)
      assert.ok(Math.abs(s.slots[1].tea - 120) < 1e-6)
      assert.equal(s.open, false)
      assert.equal(s.valveStop.ok, false)
    }
})

test('手动阀溅茶只影响已安装的镜头，关感应仍可定量接茶，擦台不抹账', () => {
  const s = setup()
  act(s, '杯签感应', 1)
  act(s, '茶阀', 1)
  tick(s, 1)
  act(s, '抹布', 1)
  assert.match(act(s, '杯签感应', 1), /先关/)
  act(s, '抹布', 1)
  act(s, '茶阀', 1)
  act(s, '杯签感应', 1)
  assert.match(act(s, 1, 0), /读不到/)
  assert.equal(s.open, false)
  act(s, '杯签感应', 1)
  act(s, '茶阀', 1)
  tick(s, 4)
  assert.equal(s.slots[1].tea, 300)
  act(s, '抹布', 1)
  act(s, '茶阀', 1)
  assert.equal(s.spill, 0)
  assert.equal(s.clean.sensorSmear, 2)
  assert.equal(s.ledger.spilled, 80)
  act(s, '杯签感应', 1)
  const t = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(t.clean.sensorSmear, 1)
  act(t, '杯签感应', 1)
  assert.equal(t.clean.sensorSmear, 0)
  assert.equal(t.sensor, false)
  assert.equal(t.ledger.spilled, 80)
})
test('镜头属于闭店检查，未装感应器的茶桶只需清积水', () => {
  for (const installed of [false, true]) {
    const s = fresh()
    s.tea = 300
    s.teaDate = 100
    if (installed) {
      s.money = 88
      for (const id of ['定量阀', '杯签感应', '杯签感应']) act(s, id, 0)
    }
    act(s, '茶阀', 0)
    tick(s, 1)
    act(s, '茶阀', 0)
    act(s, '抹布', 0)
    act(s, '茶阀', 0)
    act(s, '抹布', 0)
    act(s, '清洗站', 0)
    if (installed) {
      assert.match(act(s, '打烊', 0), /擦感应镜头/)
      act(s, '抹布', 0)
      assert.equal(closingGuide(s)[0], '杯签感应')
      act(s, '杯签感应', 0)
      act(s, '杯签感应', 0)
      act(s, '抹布', 0)
      act(s, '清洗站', 0)
    }
    act(s, '打烊', 0)
    assert.equal(s.phase, 'closed')
  }
})
test('感应接茶中继续加料造成实际溢出，长步和分帧同样污染镜头', () => {
  for (const frames of [1, 50]) {
    const s = setup()
    for (let n = 0; n < 9; n++) act(s, '糖泵', 0)
    act(s, 1, 0)
    assert.equal(s.open, true)
    tick(s, 0.5)
    s.hands[1] = { tool: '冰斗', count: 1 }
    act(s, 1, 1)
    assert.ok(s.slots[1].ice)
    for (let j = 0; j < frames; j++) tick(s, 4 / frames)
    assert.equal(s.clean.sensorSmear, 2)
    assert.equal(s.open, false)
    assert.equal(s.valveStop.ok, false)
    assert.ok(Math.abs(s.spill - 50) < 1e-6)
    assert.ok(Math.abs(s.tea - 1200) < 1e-6)
    assert.ok(Math.abs(s.tea + s.slots[1].tea + s.spill - 1500) < 1e-6)
  }
})
test('关闭感应后抽走杯子，定量阀读档仍只送完原定余量，空台开阀默认三百', () => {
  let s = setup()
  act(s, '杯签感应', 1)
  s.hands[0].tea = 100
  act(s, 1, 0)
  act(s, '茶阀', 0)
  tick(s, 1)
  act(s, 1, 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 10)
  assert.equal(s.spill, 120)
  assert.equal(s.hands[0].tea, 180)
  assert.equal(s.tea, 1300)
  assert.equal(s.open, false)
  act(s, '茶阀', 1)
  tick(s, 10)
  assert.equal(s.spill, 420)
  assert.equal(s.tea, 1000)
  assert.equal(s.open, false)
})
