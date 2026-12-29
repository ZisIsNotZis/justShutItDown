import test from 'node:test'
import { booked } from '../../tools/sim/simulate-slush.mjs'
import assert from 'node:assert/strict'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { prepared } from '../../tools/velvet-fixture.mjs'
import { guide } from '../../src/guide.js'
import { blenderFlow, strokeTime } from '../../src/blender.js'
import { volume, description, errorFor, slushWindow } from '../../src/drinks.js'
import { prepDemand } from '../../src/prep-screen.js'
import { bayHint, bagStatus } from '../../src/packing.js'
import { visitorAt } from '../../src/visitors.js'
import { packSave, unpackSave } from '../../src/saves.js'

function fill(s) {
  for (let i = 0; i < 3; i++) act(s, '加冰', 0)
  act(s, '搅拌机', 0)
}
function serveReady() {
  const s = prepared('slush')
  fill(s)
  tick(s, 6)
  act(s, '搅拌机', 0)
  tick(s, 1)
  act(s, '封杯', 0)
  return s
}
test('西瓜茉莉冰沙从原瓜到出餐，冰盒与制冰机分摊三份，搅打读档，保留标签与计时', () => {
  let s = prepared('slush')
  const o = s.book.queue[0]
  assert.match(description(o), /半糖三份冰/)
  assert.equal(prepDemand(s).ice, 3)
  assert.equal(guide(s)[0], '加冰')
  act(s, '加冰', 0)
  act(s, '制冰机', 0)
  assert.match(act(s, '搅拌机', 0), /三份冰/)
  assert.equal(s.blender.mix, undefined)
  act(s, '加冰', 0)
  act(s, '加冰', 0)
  assert.equal(s.ice.bin, 10)
  assert.equal(s.ice.reserve, 23)
  assert.equal(volume(s.hands[0]), 440)
  assert.equal(guide(s)[0], '搅拌机')
  const at = s.time
  act(s, '搅拌机', 0)
  tick(s, 0.45)
  const { inJar, inCup } = blenderFlow(s)
  assert.equal(inJar + inCup, 440)
  s = unpackSave(packSave(s))
  tick(s, 3.6)
  assert.ok(s.blender.until)
  tick(s, 2)
  assert.ok(
    Math.abs(s.blender.mix.slushUntil - at - strokeTime - 4.5 - slushWindow) <
      1e-8,
  )
  act(s, '搅拌机', 0)
  tick(s, 1)
  assert.equal(guide(s)[0], '封杯')
  act(s, '封杯', 0)
  act(s, '出餐', 0)
  assert.equal(s.ledger.flows.售茶, 1200)
  assert.equal(s.blender.register.sales, 1200)
  assert.equal(s.book.people[o.guest].drink, 'slush')
})
test('缸中放久也会化，弃料按三份冰入账，不误计奶', () => {
  const s = prepared('slush')
  fill(s)
  tick(s, 52)
  assert.equal(guide(s)[0], '冲洗搅拌机')
  act(s, '冲洗搅拌机', 1)
  assert.equal(s.ledger.wasteIce, 3)
  assert.equal(s.ledger.wasteMilk || 0, 0)
  assert.equal(s.ledger.wasteTea, 150)
})
test('预订取件晚于融化时刻会警告，交付按真实时间退杯', () => {
  const s = serveReady(),
    c = s.hands[0],
    o = s.book.queue[0]
  assert.equal(errorFor(c, o, c.slushUntil - 0.001), '')
  o.pickupAt = c.slushUntil
  s.bays.甲位 = { tool: '打包袋', cups: [c], placed: s.time, sequence: 1 }
  s.hands[0] = null
  assert.match(bayHint(s, '甲位'), /冰沙会化/)
  tick(s, c.slushUntil - s.time - 0.01)
  assert.match(bagStatus(s, s.bays.甲位), /冰沙余/)
  act(s, '甲位', 0)
  tick(s, 0.02)
  assert.match(bagStatus(s, s.hands[0]), /已化/)
  assert.match(act(s, '出餐', 0), /冰沙化成水/)
  assert.equal(s.ledger.errors, 1)
  assert.equal(s.blender.register.sold, 0)
})
test('四格冰斗按签补足余量，容量不足时只扣倒出的格', () => {
  const s = prepared('slush')
  act(s, '加冰', 0)
  act(s, 3, 0)
  act(s, '冰斗', 0)
  act(s, '加冰', 0)
  act(s, 3, 0)
  assert.equal(s.slots[3].ice, 3)
  assert.equal(s.hands[0].count, 2)
  act(s, 3, 0)
  assert.equal(s.hands[0].count, 2)
  s.slots[4] = { ...s.slots[3], ice: false, tea: 310 }
  act(s, 4, 0)
  assert.equal(s.hands[0].count, 1)
  assert.equal(volume(s.slots[4]), 480)
})
test('旧搅拌机不会擅自开卖冰沙，热天更多客人点冰沙', () => {
  const s = fresh()
  s.money = 100
  act(s, '搅拌机', 0)
  delete s.book.off.slush
  restore(s)
  assert.equal(s.book.off.slush, true)
  s.book.seed = 31
  act(s, '上架slush', 0)
  const count = (day) => {
    s.day = day
    return Array.from({ length: 1000 }, (_, n) => visitorAt(s, n).drink).filter(
      (k) => k === 'slush',
    ).length
  }
  assert.ok(count(3) > count(1))
  act(s, '下架slush', 0)
  assert.equal(count(3), 0)
})

test('四杯预订占满一盒冰，提前一秒开工导致整袋被退回', () => {
  const early = booked(10),
    timely = booked(11)
  assert.equal(early.ice, 0)
  assert.equal(timely.ice, 0)
  assert.equal(early.pickup, timely.pickup)
  assert.ok(early.margin < 0 && timely.margin > 0)
  assert.match(early.warn, /冰沙会化/)
  assert.deepEqual(
    [early.errors, early.cups, timely.errors, timely.cups],
    [1, 0, 0, 4],
  )
})
test('看板五次开工实验与取餐台实际核单时刻一致', async () => {
  const { readFileSync } = await import('node:fs')
  const html = readFileSync(
    new URL('../../dashboard.html', import.meta.url),
    'utf8',
  )
  const rows = JSON.parse(
    html.match(/<script id="slush-data" type="application\/json">([^<]+)</)[1],
  )
  assert.deepEqual(
    rows,
    [1, 10, 11, 15, 30].map((t) => {
      const { start, staged, pickup, margin, cups } = booked(t)
      return [start, staged, pickup, margin, cups]
    }),
  )
})

test('同秒开工，员工提回的冰带着路上融水，晚一秒做才赶得上整袋核单', () => {
  const cold = booked(11)
  const walked = booked(11, { refill: true })
  const later = booked(12, { refill: true })
  for (const run of [walked, later]) {
    assert.equal(run.moved, 10)
    assert.equal(run.ice, 0)
    assert.equal(run.pickup, cold.pickup)
  }
  assert.deepEqual([cold.cups, walked.cups, later.cups], [4, 0, 4])
  assert.deepEqual(
    [cold.margin, walked.margin, later.margin],
    [0.31, -0.77, 0.23],
  )
  assert.match(walked.warn, /冰沙会化/)
})

test('四杯冰沙由存冰、定量机和阿满共同供冰，三种分工都交齐，水电只记机器', () => {
  for (const quota of [2, 6, 10]) {
    const d = booked(15, { refill: true, quota })
    assert.equal(d.cups, 4)
    assert.equal(d.errors, 0)
    assert.equal(d.ice, 0)
    assert.equal(d.made, quota)
    assert.equal(d.bill, -quota)
    assert.equal(d.moved ?? 0, 10 - quota)
    assert.ok(d.margin > 0)
  }
})
