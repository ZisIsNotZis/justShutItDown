import { trackPlaces, placeKey } from '../../src/occupancy.js'
import { autoFeed, advanceReserve } from '../../src/reserve.js'
import { crewDays } from '../../tools/sim/simulate-tea-crew.mjs'
import { tapPickupRisk } from '../../src/tea-plan.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { teaDay } from '../../tools/sim/simulate-tea-day.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { pickupRisk } from '../../src/pickup.js'
import { guide } from '../../src/guide.js'
import { bayHint, handPick, replacePocket } from '../../src/packing.js'

test('三种天气 × 三种泡量 × 两种尾茶策略连续开门，交付、排放和报废守恒', () => {
  for (const [day, cups] of [
    [1, 28],
    [3, 37],
    [4, 19],
  ]) {
    for (const litres of [1, 2, 3]) {
      for (const tail of [false, true]) {
        const d = teaDay(day, litres, tail)
        assert.equal(d.cups, cups)
        assert.equal(d.errors + d.missed, 0)
        assert.equal(d.water * 1000, d.waste + 380 * d.cups)
        assert.ok(d.drain <= d.waste)
        if (day === 1 && litres === 1) assert.equal(d.waste, tail ? 360 : 3360)
      }
    }
  }
})
test('两席同帧排茶不加倍，持杯、脏手、开阀和下放时不排，读档停流', () => {
  const s = room()
  s.tea = 1100
  s.teaDate = 180
  act(s, '茶阀', 0)
  assert.match(act(s, '排茶', 0), /先停/)
  act(s, '茶阀', 0)
  s.reserve = { flow: 1 }
  assert.match(act(s, '排茶', 0), /先停/)
  delete s.reserve
  act(s, '取杯', 1)
  assert.match(act(s, '排茶', 1), /空手/)
  act(s, '倒掉', 1)
  assert.match(act(s, '排茶', 1), /洗手/)
  act(s, '排茶', 0, 20)
  command(s, 1, { id: '排茶', h: 0 })
  assert.equal(s.tea, 1000)
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(t, 2)
  assert.equal(t.tea, 1000)
  assert.equal(t.ledger.drained, 100)
  assert.equal(t.ledger.wasteTea, 100)
  assert.equal(t.ledger.spilled, 0)
})
test('骑手核袋同刻到期提前预警，临期仍可拿回，过期拦截照常', () => {
  const s = room()
  s.book.locals = 10
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  act(s, '打包袋', 1)
  for (let i = 0; i < 2; i++) {
    act(s, '取杯', 0)
    act(s, '标签机', 0)
    const cup = s.hands[0]
    Object.assign(cup, {
      tea: 380,
      lid: true,
      ice: false,
      until: o.riderAt + 3 + i,
    })
    if (!i) assert.match(pickupRisk(s, cup), /骑手/)
    else assert.equal(pickupRisk(s, cup), undefined)
    act(s, '袋内取放', 1)
  }
  act(s, '甲位', 1)
  act(s, '甲位吸管', 0)
  act(s, '甲位吸管', 0)
  const bag = s.bays.甲位
  bag.pockets = [3, 1]
  assert.equal(handPick(s, bag).slot, 3)
  assert.match(guide(s)[1], /抽 1 号杯/)
  const t = restore(structuredClone(s))
  const pick = replacePocket(t, '甲位')
  assert.equal(pick.action, '抽甲位3')
  act(t, pick.action, 0)
  assert.equal(t.hands[0].label.n, 1)
  assert.equal(guide(t)[0], '倒掉')
  assert.deepEqual(t.bays.甲位.pockets, [1])
  assert.equal(t.bays.甲位.torn, undefined)
  for (const id of ['倒掉', '清洗站', '取杯']) act(t, id, 0)
  tick(t, 1)
  act(t, '标签机', 0)
  assert.equal(t.hands[0].label.n, 1)
  t.tea = 1000
  t.teaDate = 125
  act(t, 1, 0)
  act(t, '茶阀', 0)
  tick(t, 4.75)
  act(t, '茶阀', 0)
  for (const id of [1, '封杯', '甲位', '甲位封袋']) act(t, id, 0)
  assert.equal(t.bays.甲位.straws, 2)
  assert.equal(t.tea, 620)
  tick(t, o.riderAt + 3 - t.time)
  assert.equal(t.served, 2)
  assert.equal(t.bays.甲位, null)
  assert.equal(t.ledger.cupWaste.filled, 1)
  act(s, '甲位封袋', 0)
  assert.match(bayHint(s, '甲位'), /第1杯.*抽第 1 杯.*撕封签/)
  tick(s, o.riderAt + 3 - s.time)
  assert.equal(s.served, 0)
  assert.match(s.bays.甲位.problem, /回收/)
})

test('整袋放茶和核袋都占时间，已接满的杯子不重复算，主桶不足还要重泡', () => {
  const s = room()
  s.book.locals = 10
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  const o = s.book.queue[0]
  o.riderAt = s.time
  s.tea = 1100
  const c = { label: { id: o.id, n: 1 }, tea: 0 }
  s.slots[1] = c
  assert.equal(pickupRisk(s, c, s.time + 12), undefined)
  assert.match(tapPickupRisk(s, c, s.time + 12), /主桶放茶和核袋约 13/)
  assert.equal(tapPickupRisk(s, c, s.time + 13), undefined)
  s.partner.hands[0] = { label: { id: o.id, n: 2 }, tea: 380 }
  assert.equal(tapPickupRisk(s, c, s.time + 12), undefined)
  s.tea = 250
  assert.match(tapPickupRisk(s, c, s.time + 12), /重泡/)
})
test('两种派茶范围各跑十八个纯茶班次，空桶等待、过期和撤单后的茶量守恒', () => {
  const days = crewDays()
  assert.equal(days.length, 36)
  for (const d of days) {
    assert.equal(d.errors, 0)
    assert.equal(d.water * 1000, d.servedMl + d.waste)
    assert.ok(d.batches && d.dryWait > 0)
    if (d.day === 4 && d.pace === 32) assert.equal(d.cups, 19)
  }
  assert.ok(days.some((d) => d.missed > 0))
})

test('延迟排茶只认原桶，备桶同刻泡好也不误排，换批后重新按住才生效', () => {
  const s = room()
  const places = trackPlaces()
  s.tea = 150
  s.teaDate = 240
  s.reserve = { tea: 1000, teaDate: 240, flow: 0, leaves: { rinse: 0 } }
  s.autoFeed = true
  const press = () => ({
    id: '排茶',
    h: 0,
    revision: places.snapshot(s)[placeKey('排茶')],
  })
  const drain = (data) =>
    places.apply(s, data, {}, () => act(s, data.id, 0, 0.1))
  const old = press()
  drain(old)
  assert.equal(s.tea, 50)
  s.time += 0.2
  drain(old)
  assert.equal(s.tea, 0)
  assert.ok(autoFeed(s))
  advanceReserve(s, 1)
  s.time += 1
  assert.equal(s.tea, 1000)
  assert.match(drain(old), /重新按住/)
  assert.equal(s.tea, 1000)
  assert.equal(s.ledger.drained, 150)
  drain(press())
  assert.equal(s.tea, 900)
  assert.equal(s.ledger.drained, 250)
})
test('预订客能在余期内手接时保留原杯，等到店后直接交付', () => {
  const s = room()
  s.book.locals = 10
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  delete o.riderAt
  delete o.sealRequired
  delete o.straws
  o.pickupAt = s.time + 4
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], { lid: true, tea: 380, until: o.pickupAt + 2 })
  assert.match(guide(s)[1], /等客到/)
  tick(s, 4)
  assert.equal(guide(s)[0], '出餐')
  act(s, '出餐', 0)
  assert.equal(s.served, 1)
  assert.equal(o.left, 1)
})
