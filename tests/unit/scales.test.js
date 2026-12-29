import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command, asSeat, pourSignals } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { jugDepth } from '../../src/jug.js'
import { slopeForDepth, fluid, fillSurface } from '../../src/decant-view.js'
function setup() {
  const s = fresh()
  s.money = 138
  s.tea = 3000
  for (const id of ['大口阀', '定量壶嘴', '读签秤', '大口阀']) act(s, id, 0)
  tick(s, 6)
  act(s, '大口阀', 0)
  act(s, '壶座', 0)
  const items = ['melon', 'latte', 'jasmine', 'boba', 'snow'].map(
    (drink, k) => ({ drink, extraPearls: k === 3 }),
  )
  s.book.queue = [{ id: 24, qty: 5, items, due: 500, left: 5 }]
  items.forEach(
    (line, k) =>
      (s.slots[3 + k] = {
        ...cup(),
        fruit: k === 0,
        hits: k === 0 ? 4 : 0,
        label: { id: 24, n: k + 1, ...line },
      }),
  )
  return s
}
function pour(s, i, n = 20) {
  for (let j = 0; j < n; j++) {
    tick(s, 0.1)
    act(s, '分茶' + i, 0)
  }
}
test('混单中提前移壶，另一垫按本杯读签；返工补齐按实扣，读档不复位', () => {
  let s = setup()
  assert.equal(s.money, 0)
  pour(s, 3, 5)
  assert.ok(Math.abs(s.slots[3].tea - 120) < 1e-6)
  pour(s, 4)
  s = restore(JSON.parse(JSON.stringify(s)))
  for (const i of [5, 6, 7, 3, 4]) pour(s, i)
  assert.deepEqual(
    s.slots.slice(3, 8).map((c) => c.tea),
    [300, 220, 380, 180, 0],
  )
  assert.equal(s.jug.clicks, 4)
  assert.ok(Math.abs(s.hands[0].tea - 420) < 1e-6)
  act(s, '壶座', 0)
  act(s, '读签秤', 0)
  assert.equal(s.jug.dock.doseLeft, 300)
  act(s, '读签秤', 0)
  assert.equal(s.money, 0)
  assert.equal(s.jug.dock.doseLeft, undefined)
})
test('秤垫拒绝混合底、签和订单不符、未捣够、污染与区域外，普通细倒仍可用', () => {
  for (const patch of [
    { ice: 1 },
    { milk: 1 },
    { sugar: 1 },
    { pearls: 1 },
    { hits: 3 },
    { tainted: true },
    { until: 0 },
    { label: null },
    { lid: true },
  ]) {
    const s = setup()
    Object.assign(s.slots[3], patch)
    assert.ok(act(s, '分茶3', 0))
    assert.equal(s.slots[3].tea, 0)
  }
  const s = setup()
  s.slots[6].label.extraPearls = false
  assert.match(act(s, '分茶6', 0), /有效杯签/)
  s.slots[0] = s.slots[4]
  assert.match(act(s, '分茶0', 0), /左右两排/)
  act(s, '壶座', 0)
  act(s, '读签秤', 0)
  act(s, '壶座', 0)
  act(s, '细倒0', 0)
  assert.equal(s.slots[0].tea, 6)
})
test('搭档拿走接杯后立即停流，换回补量后另一席不再显示茶流', () => {
  const s = room(setup()),
    sig = pourSignals()
  s.positions[0].x = s.positions[1].x = -1.8
  const run = () => sig.run(s, 0, { id: '分茶3', h: 0 }, 100)
  const see = () => asSeat(s, 1, () => sig.read(s, 101)[0])
  run()
  assert.equal(see(), 3)
  command(s, 1, { id: 3, h: 1 })
  assert.equal(see(), null)
  const before = s.hands[0].tea
  tick(s, 0.1)
  run()
  assert.equal(s.hands[0].tea, before)
  command(s, 1, { id: 3, h: 1 })
  for (let i = 0; i < 12; i++) {
    tick(s, 0.1)
    run()
  }
  assert.equal(s.slots[3].tea, 300)
  assert.equal(see(), null)
})
test('壶在各刻度倾斜前后，截面积分保持同样体积', () => {
  for (const ml of [1500, 1200, 900, 600, 300, 50]) {
    const g = fluid(),
      pos = g.attributes.position
    fillSurface(g, 1, slopeForDepth(jugDepth(ml)))
    let sum = 0,
      width = 0
    for (let i = 1; i < pos.count; i += 4) {
      const w = -pos.getZ(i)
      width += w
      sum += w * pos.getY(i)
    }
    assert.ok(Math.abs(sum / width - jugDepth(ml)) < 0.0001)
  }
})
