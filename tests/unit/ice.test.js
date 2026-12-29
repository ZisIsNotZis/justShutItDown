import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
test('冰盒缺几份补几份，双人不能重复拿桶，读档保留制冰倒计时', () => {
  const s = room()
  s.ice.bin = 2
  command(s, 1, { id: '制冰机', h: 1 })
  act(s, '制冰机', 0)
  assert.equal(s.hands[0], null)
  assert.equal(s.partner.hands[1].count, 10)
  tick(s, 29)
  const t = restore(JSON.parse(JSON.stringify(s)))
  command(t, 1, { id: '加冰', h: 1 })
  assert.equal(t.ice.bin, 12)
  assert.equal(t.ice.reserve, 14)
  tick(t, 1)
  assert.equal(t.ice.reserve, 20)
  tick(t, 60)
  assert.equal(t.ice.reserve, 24)
})
test('已封、重复、超量、空冰盒均不能扣冰，直接到制冰机加冰', () => {
  const s = fresh()
  s.hands[0] = { ...cup(), lid: true }
  act(s, '加冰', 0)
  s.hands[0] = { ...cup(), tea: 450 }
  act(s, '加冰', 0)
  assert.equal(s.ice.bin, 12)
  s.hands[0] = cup()
  s.ice.bin = 0
  act(s, '加冰', 0)
  assert.equal(s.hands[0].ice, false)
  act(s, '制冰机', 0)
  act(s, '制冰机', 0)
  assert.equal(s.ice.reserve, 23)
  assert.equal(s.hands[0].ice, true)
})
test('员工冰盒空时绕路，缺冰未交杯，出冰后恢复', () => {
  function run(bin, reserve) {
    const s = fresh()
    s.ice.bin = bin
    s.ice.reserve = reserve
    act(s, '接单开关', 0)
    act(s, '接单开关', 0)
    tick(s, 1)
    s.hands[0] = { ...cup(), tea: 300, fruit: true, hits: 4 }
    act(s, '标签机', 0)
    act(s, 8, 0)
    act(s, '请店员', 0)
    for (let i = 0; i < 500 && !s.served; i++) tick(s, 0.1)
    assert.equal(s.served, 1)
    return s.time - 1
  }
  const times = [run(12, 24), run(0, 24), run(0, 0)]
  console.log(
    '首杯秒数',
    times.map((t) => t.toFixed(1)),
  )
  assert.ok(times[0] < times[1] && times[1] < times[2] && times[2] > 29)
})
test('冲洗中读档和搭档补冰不吞桶，后场照常出冰，跨日清账', () => {
  const s = room()
  s.hands[0] = cup()
  act(s, '加冰', 0)
  assert.match(act(s, '打烊', 1), /撤冰/)
  act(s, '撤冰清洗', 1)
  command(s, 1, { id: '制冰机', h: 1 })
  tick(s, 1)
  const t = restore(JSON.parse(JSON.stringify(s)))
  command(t, 1, { id: '加冰', h: 1 })
  assert.equal(t.partner.hands[1].count, 12)
  assert.equal(t.ice.bin, 0)
  assert.match(act(t, '打烊', 1), /冲洗/)
  tick(t, 1)
  command(t, 1, { id: '加冰', h: 1 })
  assert.equal(t.ice.bin, 12)
  act(t, '撤冰清洗', 1)
  tick(t, 2)
  act(t, '打烊', 1)
  assert.equal(t.history[0].wasteIce, 23)
  act(t, '次日', 1)
  assert.equal(t.ice.reserve, 24)
  assert.equal(t.ice.bin, 0)
})

test('四份牌共用冰桶，受储冰、冰盒余位、手部卫生和双人占用限制', () => {
  for (const [bin, reserve, n] of [
    [0, 24, 4],
    [11, 24, 1],
    [0, 2, 2],
    [12, 24, 0],
    [0, 0, 0],
  ]) {
    const s = room()
    Object.assign(s.ice, { bin, reserve })
    s.clean.hands[0] = true
    act(s, '四份冰', 0)
    assert.equal(s.hands[0], null)
    command(s, 1, { id: '四份冰', h: 1 })
    assert.equal(s.partner.hands[1]?.count ?? 0, n)
    assert.equal(s.ice.reserve, reserve - n)
    if (!n) continue
    act(s, '制冰机', 1)
    assert.equal(s.hands[1], null)
    const t = restore(JSON.parse(JSON.stringify(s)))
    command(t, 1, { id: '加冰', h: 1 })
    assert.equal(t.ice.bin, bin + n)
    assert.equal(t.partner.hands[1], null)
  }
})

import { meltWater } from '../../src/cup-ice.js'
test('前台保冷暂停融化，封杯挡住不移队，直接入杯和先装斗都继承桶里时间', () => {
  let s = fresh()
  s.ice.bin = 8
  act(s, '四份冰', 0)
  tick(s, 60)
  act(s, '加冰', 0)
  assert.deepEqual(s.ice.binAges, [60, 60, 60, 60])
  tick(s, 180)
  s = restore(JSON.parse(JSON.stringify(s)))
  s.hands[0] = { ...cup(), lid: true }
  act(s, '加冰', 0)
  assert.equal(s.ice.binAges.length, 4)
  s.hands[0].lid = false
  act(s, '加冰', 0)
  assert.equal(meltWater(s.hands[0], s.time), 30)
  act(s, '冰斗', 1)
  act(s, '加冰', 1)
  assert.deepEqual(s.hands[1].iceAt, [180, 180, 180, 240])
  assert.equal(s.ice.binAges, undefined)
  assert.equal(s.ice.bin, 7)
})
test('退回后场的余冰保留桶外时间，新出冰排在后，混桶先滤掉化尽的份数', () => {
  let s = fresh()
  s.ice.bin = 0
  act(s, '制冰机', 0)
  tick(s, 45)
  act(s, '制冰机', 0)
  assert.equal(s.hands[0].count, 6)
  assert.equal(s.ice.reserve, 24)
  assert.deepEqual(s.ice.reserveAges, Array(6).fill(45))
  act(s, '加冰', 0)
  act(s, '撤冰清洗', 0)
  assert.equal(s.ice.binAges, undefined)
  tick(s, 3)
  act(s, '制冰机', 0)
  assert.deepEqual(s.hands[0].iceAt, [
    ...Array(6).fill(3),
    ...Array(6).fill(48),
  ])
  tick(s, 75)
  s = restore(structuredClone(s))
  act(s, '冰斗', 1)
  assert.match(act(s, '桶内装冰', 1), /滤掉/)
  assert.equal(s.hands[0].count, 12)
  assert.equal(s.hands[1].count, 0)
  act(s, '加冰', 0)
  assert.deepEqual(s.ice.binAges, Array(6).fill(75))
  assert.equal(s.ledger.wasteIce, 12)
  assert.equal(s.ice.bin, 6)
  assert.equal(s.hands[0], null)
})
test('旧双人档从恢复日起计，搭档提桶到半程再读档，补斗不续期', () => {
  let s = room()
  const use = (id, h) => command(s, 1, { id, h })
  s.ice.bin = 8
  use('四份冰', 0)
  delete s.partner.hands[0].iceAt
  tick(s, 7)
  s = room(restore(structuredClone(s)))
  tick(s, 30)
  s = room(restore(structuredClone(s)))
  use('冰斗', 1)
  use('桶内装冰', 1)
  assert.deepEqual(s.partner.hands[1].iceAt, Array(4).fill(7))
  assert.equal(s.partner.hands[0], null)
})
