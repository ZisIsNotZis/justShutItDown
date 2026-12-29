import { trackPlaces } from '../../src/occupancy.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, fresh, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { closingGuide } from '../../src/closing-guide.js'

test('冰斗共用，只买一次，跨读档从两处补冰；余冰弃掉再冲洗', () => {
  let s = room()
  const peer = (id) => command(s, 1, { id, h: 1 })
  peer('冰斗')
  assert.equal(s.money, 12)
  assert.match(act(s, '冰斗', 0), /搭档/)
  s.ice.bin = 2
  peer('加冰')
  assert.equal(s.ice.bin, 0)
  s = room(restore(structuredClone(s)))
  peer('制冰机')
  peer('制冰机')
  assert.equal(s.ice.reserve, 22)
  assert.equal(s.partner.hands[1].count, 4)
  assert.match(act(s, '撤冰清洗', 0), /挂回/)
  s.slots[8] = cup()
  peer(8)
  peer(8)
  assert.equal(s.partner.hands[1].count, 3)
  peer('冰斗')
  assert.equal(s.ledger.wasteIce, 3)
  act(s, '撤冰清洗', 0)
  assert.match(peer('冰斗'), /冲洗/)
  tick(s, 2)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  const cash = s.money
  act(s, '冰斗', 0)
  assert.equal(s.money, cash)
  act(s, '制冰机', 0)
  assert.equal(closingGuide(s)[0], '冰斗')
  act(s, '冰斗', 0)
  assert.equal(closingGuide(s)[0], '撤冰清洗')
  assert.match(act(s, '打烊', 0), /撤冰/)
})
test('扣冰前核容量、污染、时效和杯盖，去冰签仍可能做错', () => {
  const s = fresh()
  s.clean.hands[0] = true
  assert.match(act(s, '冰斗', 0), /洗手/)
  act(s, '清洗站', 0)
  act(s, '冰斗', 0)
  act(s, '加冰', 0)
  for (const extras of [
    { lid: true },
    { tea: 441 },
    { stale: true },
    { tainted: true },
    { until: 0 },
    { ice: true },
  ]) {
    s.slots[3] = { ...cup(), ...extras }
    act(s, 3, 0)
    assert.equal(s.hands[0].count, 4)
  }
  for (let i = 3; i < 8; i++) {
    s.slots[i] = { ...cup(), tea: 440, label: { ice: false } }
    act(s, i, 0)
    assert.equal(s.slots[i].ice, i < 7)
  }
  assert.equal(s.hands[0].count, 0)
  assert.equal(s.ice.bin, 8)
})
test('冰斗挂架和冲洗键随工位一起搬，搬动期间另一人不能操作', () => {
  const s = room()
  command(s, 1, { id: '加冰', h: 0, move: true })
  for (const id of ['冰斗', '撤冰清洗'])
    assert.match(command(s, 0, { id, h: 0 }), /搬台/)
  assert.equal(s.money, 30)
  assert.equal(s.ice.bin, 12)
  s.positions[1].x = 2.35
  command(s, 1, { id: '后台', h: 0, move: true })
  s.positions[0].x = 1.7
  command(s, 0, { id: '冰斗', h: 0 })
  assert.equal(s.hands[0].tool, '冰斗')
})

test('提桶随行补斗，搭档不能隔空舀冰，半斗续装、读档和末桶守恒', () => {
  let s = room()
  s.ice.bin = 3
  const peer = (id, h = 0) => command(s, 1, { id, h })
  peer('冰斗')
  act(s, '制冰机', 1)
  assert.match(peer('桶内装冰'), /另一手/)
  assert.equal(s.hands[1].count, 9)
  act(s, '制冰机', 1)
  peer('制冰机', 1)
  peer('桶内装冰')
  peer('桶内装冰')
  assert.deepEqual(
    s.partner.hands.map((c) => c.count),
    [4, 5],
  )
  s.positions[1].x = 1
  for (let i = 0; i < 9; i++) {
    s.slots[8] = cup()
    peer(8)
    assert.ok(s.slots[8].ice)
    if (i === 1) {
      s = room(restore(structuredClone(s)))
      peer('桶内装冰')
      assert.deepEqual(
        s.partner.hands.map((c) => c.count),
        [4, 3],
      )
    }
    if (i === 5) peer('桶内装冰')
  }
  assert.equal(s.partner.hands[1], null)
  assert.equal(s.partner.hands[0].count, 0)
  assert.equal(s.ice.reserve, 15)
  assert.equal(s.ice.bin, 3)
  assert.ok(s.ice.doserUsed)
})

test('单格从前台、后场和手提桶只舀一份，仍受搬台、脏手和斗容量限制', () => {
  const s = room()
  const use = (id) => command(s, 0, { id, h: 1 })
  assert.match(use('单格制冰机'), /先拿冰斗/)
  s.positions[0].x = 0
  use('冰斗')
  command(s, 1, { id: '加冰', move: true, h: 0 })
  assert.match(use('单格加冰'), /搬台/)
  command(s, 1, { id: '右一', move: true, h: 0 })
  s.clean.hands[1] = true
  assert.match(use('单格制冰机'), /洗手/)
  s.clean.hands[1] = false
  use('单格加冰')
  use('单格制冰机')
  assert.equal(s.hands[1].count, 2)
  assert.equal(s.ice.bin, 11)
  assert.equal(s.ice.reserve, 23)
  act(s, '制冰机', 0)
  use('单格桶内装冰')
  assert.equal(s.hands[0], null)
  assert.equal(s.hands[1].count, 3)
  use('单格加冰')
  use('单格加冰')
  assert.equal(s.ice.bin, 10)
  assert.equal(s.hands[1].count, 4)
})

import { prepared } from '../../tools/velvet-fixture.mjs'
test('手中冰沙逐格计融冰，读档补齐，不重复扣冰', () => {
  let s = prepared('slush')
  for (const id of ['冰斗', '加冰', '单格手中加冰']) act(s, id, 1)
  assert.equal(s.hands[1].count, 3)
  const start = s.time
  tick(s, 2)
  s = restore(structuredClone(s))
  act(s, '手中加冰', 1)
  act(s, '手中加冰', 1)
  assert.deepEqual(s.hands[0].iceAt, [start, start, start])
  assert.equal(s.hands[1].count, 1)
})
test('搭档左手持斗只给自己右手倒，脏手、封杯、搅拌、满杯均不扣冰', () => {
  const s = room()
  act(s, '取杯', 0)
  const peer = (id, h = 0) => command(s, 1, { id, h })
  peer('冰斗')
  peer('加冰')
  s.positions[1].x = 0
  peer('取杯', 1)
  const [d, c] = s.partner.hands
  s.partner.dirty[1] = true
  assert.match(peer('手中加冰'), /洗手/)
  s.partner.dirty[1] = false
  for (const [key, value] of [
    ['atBlender', true],
    ['lid', true],
    ['tea', 490],
    ['tainted', true],
  ]) {
    const before = c[key]
    c[key] = value
    peer('手中加冰')
    assert.equal(d.count, 4)
    c[key] = before
  }
  peer('手中加冰')
  assert.equal(d.count, 3)
  assert.ok(c.ice)
  assert.ok(!s.hands[0].ice)
})
test('第五格只买一次，装满读档、归还报废、两席换手和拆装', () => {
  let s = room()
  act(s, '冰斗', 0)
  s.money = 7
  assert.match(act(s, '冰斗扩格', 0), /还差/)
  assert.equal(s.doserClip, undefined)
  s.money = 8
  act(s, '冰斗扩格', 0)
  assert.equal(s.money, 0)
  assert.equal(s.ledger.flows.设备, -2600)
  act(s, '加冰', 0)
  assert.equal(s.ice.bin, 7)
  assert.match(act(s, '冰斗扩格', 0), /先用完/)
  s = room(restore(structuredClone(s)))
  assert.equal(s.hands[0].count, 5)
  assert.match(act(s, '制冰机', 0), /五格已满/)
  act(s, '冰斗', 0)
  assert.equal(s.ledger.wasteIce, 5)
  const peer = (id) => command(s, 1, { id, h: 1 })
  peer('冰斗')
  assert.equal(s.partner.hands[1].extra, true)
  peer('冰斗扩格')
  assert.equal(s.doserClip, '挂架')
  peer('制冰机')
  assert.equal(s.partner.hands[1].count, 4)
  peer('冰斗')
  act(s, '冰斗', 0)
  act(s, '冰斗扩格', 0)
  s.hands[1] = { tool: '冰桶', count: 6 }
  act(s, '桶内装冰', 0)
  assert.equal(s.hands[0].count, 5)
  assert.equal(s.hands[1].count, 1)
  assert.equal(s.money, 0)
  assert.equal(s.ledger.flows.设备, -2600)
})

test('冰斗扫过后才封盖，三格冰沙缺一格留开口，独立手动封口照常', () => {
  const s = room()
  s.slots[9] = { ...cup(), tea: 150, label: { drink: 'slush', ice: true } }
  const use = (id, h, afterIce = false) =>
    command(s, 1, {
      id,
      h,
      afterIce,
      expectedTool: afterIce ? '杯盖' : undefined,
    })
  s.ice.bin = 2
  use('冰斗', 0)
  use('加冰', 0)
  use('封杯', 1)
  use(9, 0)
  assert.equal(s.slots[9].ice, 2)
  assert.match(use(9, 1, true), /没加够/)
  assert.equal(s.slots[9].lid, false)
  assert.equal(s.partner.hands[1].count, 5)
  s.ice.bin = 1
  use('加冰', 0)
  use(9, 0)
  use(9, 1, true)
  assert.equal(s.slots[9].ice, 3)
  assert.ok(s.slots[9].lid)
  s.slots[10] = { ...cup(), tea: 300, label: { ice: false } }
  use(10, 1)
  assert.ok(s.slots[10].lid)
  assert.equal(s.partner.hands[1].count, 3)
})
test('两手请求之间搭档换上一杯同款有冰茶，旧盖不会扣在新杯上', () => {
  const s = room()
  const place = trackPlaces(),
    connection = {}
  s.positions[0].x = 0
  s.slots[9] = { ...cup(), tea: 300 }
  const revision = place.snapshot(s)[9]
  const use = (id, h) => command(s, 1, { id, h })
  use('冰斗', 0)
  use('加冰', 0)
  use('封杯', 1)
  const sweep = (h) => {
    const data = {
      id: 9,
      h,
      revision,
      expectedTool: h ? '杯盖' : '冰斗',
      afterIce: !!h,
    }
    return place.apply(s, data, connection, () => command(s, 1, data))
  }
  sweep(0)
  assert.ok(s.slots[9].ice)
  s.hands[1] = structuredClone(s.slots[9])
  command(s, 0, { id: 9, h: 0 })
  command(s, 0, { id: 9, h: 1 })
  assert.ok(s.hands[0]?.ice)
  assert.match(sweep(1), /杯位变了/)
  assert.equal(s.slots[9].lid, false)
  assert.equal(s.partner.hands[1].count, 5)
})

import { iceTicket } from '../../src/ice-doser.js'
test('按签扫冰时换了同款杯签也停手，去冰单跳过冰斗，封口前复查冰量', () => {
  const s = room()
  s.positions[0].x = 1.4
  act(s, '接单开关', 0)
  const order = s.book.queue[0]
  order.qty = order.left = 3
  order.items = [true, true, false].map((ice) => ({ drink: 'melon', ice }))
  const c = (s.slots[9] = {
    ...cup(),
    fruit: true,
    hits: 4,
    tea: 300,
    label: { id: order.id, n: 1, drink: 'melon', ice: true },
  })
  act(s, '冰斗', 0)
  act(s, '加冰', 0)
  act(s, '封杯', 1)
  const pass = iceTicket(s, c)
  const use = (h, icePass) =>
    command(s, 0, {
      id: 9,
      h,
      icePass,
      expectedTool: h ? '杯盖' : '冰斗',
      afterIce: !!h,
    })
  c.label.n = 2
  assert.match(use(0, pass), /有变/)
  assert.match(use(1, pass), /有变/)
  assert.match(use(1, iceTicket(s, c)), /没加够/)
  c.label.n = 3
  c.label.ice = false
  const dry = iceTicket(s, c)
  assert.match(use(0, dry), /去冰杯/)
  assert.equal(s.hands[0].count, 4)
  c.ice = true
  assert.match(use(1, dry), /有变/)
  assert.equal(s.hands[1].count, 5)
  c.ice = false
  use(1, dry)
  assert.equal(c.lid, true)
  assert.equal(s.hands[1].count, 4)
})
test('按签起扫不认过期、已交、作废、缺签、饮品不符或错冰量', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  const c = { ...cup(), label: { id: o.id, n: 1, drink: 'melon', ice: true } }
  assert.ok(iceTicket(s, c))
  for (const change of [
    { void: true },
    { ice: false },
    { drink: 'latte' },
    { id: 456 },
    { n: 2 },
  ])
    assert.equal(
      iceTicket(s, { ...c, label: { ...c.label, ...change } }),
      undefined,
    )
  for (const change of [
    { label: null },
    { lid: true },
    { tainted: true },
    { until: s.time },
    { ice: 2 },
  ])
    assert.equal(iceTicket(s, { ...c, ...change }), undefined)
  o.items = [{ drink: 'melon', ice: true, done: true }]
  assert.equal(iceTicket(s, c), undefined)
})

import { cubeLife, slushLife, meltWater } from '../../src/cup-ice.js'
test('补斗空位留新冰，先倒另外三格旧冰，接进冰沙的水量和寿命不重置', () => {
  let s = prepared('slush')
  act(s, '冰斗', 1)
  act(s, '加冰', 1)
  const start = s.time
  s.slots[8] = cup()
  act(s, 8, 1)
  tick(s, cubeLife / 2)
  act(s, '制冰机', 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  const [drink, doser] = s.hands
  assert.deepEqual(doser.iceAt, [s.time, start, start, start])
  act(s, '手中加冰', 1)
  assert.deepEqual(drink.iceAt, [start, start, start])
  assert.equal(slushLife(drink, s.time), 22.5)
  assert.equal(meltWater(drink, s.time), 90)
  assert.deepEqual(doser.iceAt, [s.time, null, null, null])
  assert.equal(doser.count, 1)
})
test('搭档旧档冰斗从恢复时起算，融完不能倒水冒充冰或补新，挂回只报废一次', () => {
  let s = room()
  const use = (id) => command(s, 1, { id, h: 1 })
  use('冰斗')
  use('单格制冰机')
  delete s.partner.hands[1].iceAt
  tick(s, 7)
  s = room(restore(JSON.parse(JSON.stringify(s))))
  const d = s.partner.hands[1]
  assert.deepEqual(d.iceAt, [s.time])
  tick(s, cubeLife)
  const reserve = s.ice.reserve
  s.slots[8] = cup()
  use(8)
  use('制冰机')
  assert.equal(d.count, 1)
  assert.ok(!s.slots[8].ice)
  assert.equal(reserve, s.ice.reserve)
  use('冰斗')
  use('冰斗')
  assert.equal(s.ledger.wasteIce, 1)
  assert.equal(s.partner.hands[1].count, 0)
})
