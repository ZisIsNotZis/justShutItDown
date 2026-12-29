import test from 'node:test'
import assert from 'node:assert/strict'
import { overlap, overlapMorning } from '../../tools/sim/simulate-overlap.mjs'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { trackPlaces } from '../../src/occupancy.js'
import { plannedWater, prepReport } from '../../src/prep-screen.js'
import { waterBill } from '../../src/boiler.js'
test('年会叠运动会手递29杯，隔离果皮清运、提桶和定量烧水的影响', () => {
  const results = []
  for (const clean of [false, true])
    for (const front of [false, true]) {
      const r = overlap({ clean, front })
      results.push(r)
      assert.equal(r.ledger.errors, 0)
      assert.equal(r.ledger.flows.售茶, 28700)
      assert.equal(r.ledger.flows.打包袋, undefined)
      assert.equal(r.reviews[1].kind, '好评')
      assert.equal(r.reviews[0].kind, !clean ? '卫生' : front ? '好评' : '久等')
      assert.deepEqual(r.buckets, front ? [12, 12, 12] : [])
    }
  for (const i of [0, 2]) {
    assert.ok(results[i].walked - results[i + 1].walked > 140)
    assert.ok(results[i].reviews[0].wait - results[i + 1].reviews[0].wait > 55)
  }
  const { ledger, quote, reviews } = overlap({ hold: true })
  assert.equal(reviews[0].kind, '好评')
  assert.equal(ledger.water, 19)
  assert.equal(ledger.flows.烧水费, -quote.prep.water)
  assert.equal(results[3].ledger.flows.烧水费, -192)
  const billed = [
    '烧水费',
    '茶底',
    '糖浆',
    '珍珠',
    '订干珠',
    '鲜奶进货',
    '杯材',
  ].reduce((sum, k) => sum - ledger.flows[k], 0)
  assert.equal(billed, quote.withCups.total + quote.prep.total)
  assert.equal(quote.afterReserve - billed, 50)
})
test('烧水单只采开早预订，变更须重设，停补后可继续，读档保留半格', () => {
  let { s } = overlapMorning()
  assert.equal(plannedWater(s), 19)
  act(s, '按单烧水', 0)
  act(s, '烧水机', 0)
  tick(s, 3)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(s.boiler.limit, 19)
  act(s, '小叶接0', 0)
  assert.equal(s.boiler.limit, 19)
  const revised = plannedWater(s)
  assert.ok(revised < 19)
  act(s, '按单烧水', 0)
  assert.equal(s.boiler.limit, revised)
  act(s, '补水开关', 0)
  assert.equal(s.boiler.limit, undefined)
  assert.equal(s.boiler.hold, false)
  assert.equal(waterBill(s), 12)
})
test('两席共用下牌，旧停补点击与过时预订都不改新计划', () => {
  const s = room(overlapMorning().s)
  const places = trackPlaces()
  const snapshot = places.snapshot(s)
  const packet = {
    id: '按单烧水',
    h: 0,
    waterTarget: plannedWater(s),
    revision: snapshot.补水开关,
  }
  assert.match(places.changed(s, { ...packet, waterTarget: 1 }), /用水量变了/)
  assert.match(
    places.apply(s, packet, 1, () => command(s, 1, packet)),
    /预订 19 升/,
  )
  assert.match(
    places.changed(s, { id: '补水开关', revision: packet.revision }),
    /状态已变/,
  )
})

test('开早单据按冰盒缺口重算，菜单改变后提醒重设，营业中不沿用旧建议', () => {
  const { s } = overlapMorning()
  act(s, '看备料', 0)
  const hints = () => prepReport(s).route.join(' ')
  assert.match(hints(), /19 升.*29 份冰.*至少提 3 趟.*清果皮/)
  act(s, '按单烧水', 0)
  act(s, '制冰机', 0)
  act(s, '加冰', 0)
  assert.match(hints(), /已设 19 升.*17 份冰.*至少提 2 趟/)
  act(s, '小叶接0', 0)
  assert.match(hints(), /仍按 19 升.*重设/)
  act(s, '接单开关', 0)
  assert.deepEqual(prepReport(s).route, [])
})
test('五杯只烧两升，茶包太大不扣料，自动停补跨大步计时，改接散单可补满', () => {
  for (const dt of [0.1, 10]) {
    let s = fresh()
    s.book.office = { qty: 5, take: 5 }
    assert.match(act(s, '按单烧水', 0), /备料屏/)
    act(s, '装备料屏', 0)
    act(s, '按单烧水', 0)
    act(s, '烧水机', 0)
    act(s, '茶包', 0)
    assert.match(act(s, '泡茶', 0), /超出预订量/)
    for (let i = 0; i < Math.round(10 / dt); i++) tick(s, dt)
    s = restore(JSON.parse(JSON.stringify(s)))
    assert.equal(s.boiler.hold, true)
    assert.equal(s.boiler.litres, 2)
    assert.equal(s.boiler.progress, 0)
    assert.equal(waterBill(s), 16)
    assert.equal(s.hands[0].tool, '茶包')
    act(s, '补水开关', 1)
    tick(s, 6)
    assert.equal(s.boiler.litres, 5)
    assert.equal(waterBill(s), 40)
    act(s, '泡茶', 0)
    assert.equal(s.ledger.water, 3)
  }
})
