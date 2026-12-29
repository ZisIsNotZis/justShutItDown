import { committedPour } from '../../src/press.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { station } from '../../tools/sim/simulate-pump.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { tasks } from '../../src/hygiene.js'
import { room, command } from '../../src/coop.js'
function start(tea) {
  const s = station(tea)
  act(s, '联动泵', 0)
  act(s, '联动泵', 0)
  return s
}
const cups = (s) => s.slots.slice(3, 8).map((c) => c?.tea)
test('满壶联动二十锤，分帧与存档不影响五杯，泵管随锤头清洗', () => {
  const s = start()
  let t = start()
  tick(s, 17)
  for (let i = 0; i < 340; i++) {
    tick(t, 0.05)
    if (i % 7 === 0) t = restore(JSON.parse(JSON.stringify(t)))
  }
  assert.deepEqual(cups(t), [300, 300, 300, 300, 300])
  assert.deepEqual(t.slots, s.slots)
  assert.deepEqual(t.press, s.press)
  assert.equal(s.jug.dock.tea, 0)
  assert.equal(s.press.count, 20)
  assert.equal(s.money, 16)
  assert.equal(s.press.filled, 5)
  assert.ok(tasks(s).includes('洗锤头'))
  act(s, '洗锤头', 0)
  tick(s, 3.1)
  assert.equal(s.press.dirtyUntil, null)
})
test('缺茶留半杯，重新接壶只补差额，跳过封口和污染杯', () => {
  const s = start(440)
  s.slots[4].lid = true
  s.slots[5].tainted = true
  tick(s, 16)
  assert.deepEqual(cups(s), [300, 0, 0, 140, 0])
  s.tea = 460
  act(s, '大口阀', 0)
  tick(s, 2)
  act(s, '联动泵', 0)
  tick(s, 12)
  assert.deepEqual(cups(s), [300, 0, 0, 300, 300])
  assert.equal(s.press.count, 12)
  assert.equal(s.jug.dock.tea, 0)
})
test('联机中途停泵，搭档无法取壶、抢杯或并流灌茶', () => {
  const s = room(start())
  s.positions[1].x = -2
  tick(s, 2)
  assert.equal(s.press.stage, 'dose')
  const use = (id) => command(s, 1, { id, h: 0 })
  use('壶座')
  use(3)
  assert.equal(s.partner.hands[0], null)
  s.partner.hands[0] = { tea: 90 }
  use('分茶3')
  assert.equal(s.partner.hands[0].tea, 90)
  const n = s.slots[3].tea
  assert.ok(n > 0 && n < 300)
  act(s, '联动泵', 0)
  tick(s, 4)
  assert.equal(s.slots[3].tea, n)
  assert.equal(s.jug.dock.tea + n, 1500)
  act(s, '联动泵', 0)
  tick(s, 20)
  assert.equal(s.press.count, 20)
  assert.deepEqual(cups(s), [300, 300, 300, 300, 300])
})
test('茶到期瞬间截流，杯中沿用原期限', () => {
  const s = start()
  s.jug.dock.until = s.time + 2
  tick(s, 20)
  assert.ok(Math.abs(s.slots[3].tea - 115.2) < 1e-7)
  assert.equal(s.slots[3].until, 8)
  assert.equal(s.press.count, 4)
  assert.equal(s.press.stage, 'idle')
})

test('首杯出茶后就能取杯加冰封盖，后四杯继续联动', () => {
  const s = start()
  tick(s, 3)
  act(s, 3, 0)
  act(s, '加冰', 0)
  act(s, '封杯', 0)
  assert.ok(s.hands[0].lid)
  assert.equal(s.hands[0].tea, 300)
  assert.ok(s.press.linked)
  tick(s, 13)
  assert.deepEqual(cups(s), [undefined, 300, 300, 300, 300])
})

import { mixedPump } from '../../tools/sim/simulate-pump.mjs'
function smart() {
  const s = mixedPump()
  act(s, '联动泵', 0)
  act(s, '联动泵', 0)
  return s
}
test('左排混单只捣瓜，按签分茶补差，跨帧和中途存档都守恒', () => {
  const a = smart()
  let b = smart()
  for (const s of [a, b]) s.slots[4].tea = 60
  tick(a, 18)
  for (let i = 0; i < 180; i++) {
    tick(b, 0.1)
    if (i % 7 === 0) b = restore(JSON.parse(JSON.stringify(b)))
  }
  for (const s of [a, b]) {
    assert.deepEqual(cups(s), [300, 380, 300, 220, 220])
    assert.equal(s.press.count, 8)
    assert.equal(s.press.filled, 5)
    assert.equal(s.jug.dock.tea, 140)
    assert.deepEqual(
      s.slots.slice(3, 8).map((c) => c.until),
      [230, 290, 230, 290, 290],
    )
  }
})
test('读签联动绕开作废、混合、无签、雪线和已交杯', () => {
  const s = smart()
  s.slots[3].label.void = true
  s.slots[4].sugar = 1
  delete s.slots[5].label
  s.slots[6].label.drink = s.book.queue[1].items[2].drink = 'snow'
  s.book.queue[1].items[3].done = true
  tick(s, 19)
  assert.deepEqual(cups(s), [0, 0, 0, 0, 0])
  assert.equal(s.press.count, 0)
  assert.equal(s.jug.dock.tea, 1500)
})
test('分茶途中撤签即停，搭档不能中途关秤，已落茶留在杯里', () => {
  const s = room(smart())
  tick(s, 4)
  const c = s.slots[4]
  assert.ok(c.tea > 0 && c.tea < 380)
  const initial = c.tea
  act(s, '读签秤', 1)
  assert.equal(s.jug.scales, true)
  c.label.void = true
  tick(s, 8)
  assert.equal(c.tea, initial)
  assert.equal(s.press.stage, 'idle')
  assert.equal(s.press.filled, 1)
  assert.equal(s.ledger.pumpFills, 1)
  assert.equal(s.jug.dock.tea + c.tea, 1200)
})
test('联动备茶只抵扣来得及灌完的杯，上一杯残留到期立即截流，读档不丢茶', () => {
  const s = start()
  const items = s.slots.slice(3, 8).map((c, i) => {
    c.label = { id: 8, n: i + 1, drink: 'melon' }
    return { ...c.label }
  })
  s.book.queue = [{ id: 8, qty: 5, left: 5, due: 300, items }]
  s.slots[3].until = s.time + 5
  assert.equal(committedPour(s, true), 300)
  tick(s, 4.7)
  const t = restore(JSON.parse(JSON.stringify(s)))
  for (const shop of [s, t]) {
    tick(shop, 8)
    assert.equal(shop.slots[3].tea, 300)
    assert.ok(shop.slots[4].tea > 0 && shop.slots[4].tea < 300)
    assert.equal(shop.slots[5].hits, 0)
    assert.equal(shop.press.stage, 'idle')
    assert.equal(shop.press.filled, 1)
    assert.equal(
      cups(shop).reduce((a, b) => a + b, shop.jug.dock.tea),
      1500,
    )
  }
  assert.deepEqual(cups(t), cups(s))
})

test('最后一杯停泵后，回程只让定量阀补壶，搭档不能提壶，读档不再抽茶', () => {
  let s = room(start())
  s.tea = 1500
  s.auto = true
  const use = (id) => command(s, 1, { id, h: 0 })
  tick(s, 2)
  assert.equal(s.press.stage, 'dose')
  assert.match(use('大口阀'), /占用/)
  while (s.time < 24 && s.press.stage !== 'home') tick(s, 0.05)
  assert.equal(s.press.stage, 'home')
  assert.deepEqual(cups(s), [300, 300, 300, 300, 300])
  s.auto = false
  assert.match(use('大口阀'), /占用/)
  s.auto = true
  assert.match(use('大口阀'), /满壶自停/)
  tick(s, 0.1)
  assert.match(use('壶座'), /占用/)
  assert.ok(Math.abs(s.jug.dock.tea - 25) < 1e-6)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 6.1)
  assert.equal(s.press.stage, 'idle')
  assert.equal(s.jug.running, false)
  assert.equal(s.tea, 0)
  assert.equal(s.jug.dock.tea, 1500)
  assert.equal(s.ledger.pumpFills, 5)
  assert.equal(s.ledger.spilled, 0)
})
