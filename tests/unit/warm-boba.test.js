import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore, fresh } from '../../src/shop.js'
import {
  recipe,
  heating,
  atTemperature,
  errorFor,
  shakeable,
} from '../../src/drinks.js'
import { beforeOpening } from '../../tools/warm-boba-fixture.mjs'
import { warmMorning, warmDozen } from '../../tools/sim/simulate-warm.mjs'
import { guide } from '../../src/guide.js'
import { prepDemand } from '../../src/prep-screen.js'
import { quickReference } from '../../src/handbook.js'
import { foldRows } from '../../src/paper.js'
import { visitorAt } from '../../src/visitors.js'

for (const double of [false, true]) {
  test((double ? '双份' : '单份') + '暖珠按签舀取，读档旋杯、趁热交付', () => {
    let s = beforeOpening(double)
    const use = (id, h = 0) => act(s, id, h)
    use('上架warmBoba')
    use('接单开关')
    assert.match(use('限售warmBoba'), /仍算一杯/)
    tick(s, 27)
    use('接单开关')
    assert.equal(s.book.remaining.warmBoba, 0)
    use('取杯')
    use('标签机')
    const { label } = s.hands[0]
    const r = recipe(label)
    assert.equal(label.drink, 'warmBoba')
    assert.equal(label.ice, false)
    assert.equal(label.sugar, double ? 1 : 2)
    assert.equal(r.tea, double ? 150 : 195)
    assert.equal(r.pearls, double ? 2 : 1)
    assert.equal(
      quickReference(s)[0].key,
      double ? 'doubleWarmBoba' : 'warmBoba',
    )
    assert.deepEqual(foldRows(label), [
      ['热饮', '鲜奶'],
      [double ? '双珠' : '珠'],
    ])
    for (let i = 0; i < r.pearls; i++) {
      assert.equal(guide(s)[0], '珍珠锅')
      use('珍珠锅')
    }
    const pearlExpiry = s.hands[0].until
    use('鲜奶', 1)
    use('鲜奶')
    for (let i = 0; i < label.sugar; i++) use('糖泵')
    use(1)
    use('茶阀')
    tick(s, r.tea / 80)
    use('茶阀')
    const c = s.slots[1]
    assert.ok(heating(c, s.time))
    assert.ok(!heating({ ...c, pearls: r.pearls - 1 }, s.time))
    assert.ok(!heating({ ...c, milk: 0 }, s.time))
    assert.ok(!heating({ ...c, sugar: 0 }, s.time))
    assert.ok(!heating({ ...c, ice: true }, s.time))
    tick(s, 1.5)
    s = restore(structuredClone(s))
    assert.equal(s.slots[1].heatMix, 0.5)
    tick(s, r.heatSeconds - 1.6)
    assert.equal(atTemperature(s.slots[1], s.time), false)
    tick(s, 0.1)
    assert.ok(atTemperature(s.slots[1], s.time))
    use(1)
    use('封杯')
    assert.equal(shakeable(s.hands[0], s.time), false)
    assert.equal(
      s.hands[0].until,
      Math.min(s.teaDate, s.kitchen.milkUntil, pearlExpiry),
    )
    assert.equal(errorFor(s.hands[0], label, s.time), '')
    use('出餐')
    assert.equal(s.ledger.flows.售茶, double ? 1200 : 1100)
    assert.equal(s.kitchen.pot.left, 6 - r.pearls)
  })
}
test('旧店不改口味，开售后冷饮仍有人点，骑手不接暖珠', () => {
  const old = fresh()
  delete old.book.off.warmBoba
  const s = restore(old)
  assert.equal(s.book.off.warmBoba, true)
  s.book.seed = 91
  assert.equal(visitorAt(s, 4).drink, 'boba')
  act(s, '上架warmBoba', 0)
  const seen = new Set()
  for (let n = 4; n < 300; n++) {
    const v = visitorAt(s, n)
    if (v.rider) assert.notEqual(v.drink, 'warmBoba')
    seen.add(v.drink)
  }
  assert.ok(seen.has('warmBoba') && seen.has('boba'))
})
test('楼上会计订两冰两热和十二杯时仍要双份，备料按每杯签计算', () => {
  const fourth = warmMorning(true, true, true)
  assert.deepEqual(
    fourth.book.queue[0].items.map((x) => recipe(x).pearls || 0),
    [0, 0, 2, 2],
  )
  const fifth = warmDozen(true, true)
  assert.deepEqual(prepDemand(fifth), {
    cups: 12,
    tea: 2360,
    milk: 1560,
    pearls: 12,
    fruit: 0,
    sugar: 12,
    ice: 8,
  })
})

test('阿满兼接右热垫，黄灯不抢杯，读档后等绿灯再封口交付', () => {
  let s = beforeOpening()
  s.money = 100
  s.wings = true
  const use = (id, h = 0) => act(s, id, h)
  use('上架warmBoba')
  use('接单开关')
  tick(s, 27)
  use('接单开关')
  use('请店员')
  use('阀旁接杯')
  use('取杯')
  use('标签机')
  use('珍珠锅')
  use('珍珠锅')
  use('鲜奶', 1)
  use('鲜奶')
  use('糖泵')
  use(1)
  use('茶阀')
  tick(s, 150 / 80)
  use('茶阀')
  use(1)
  use(2)
  assert.ok(heating(s.slots[2], s.time))
  tick(s, 5)
  s = restore(structuredClone(s))
  tick(s, 4.9)
  assert.ok(s.slots[2], '黄灯时提前取走了杯子')
  assert.ok(!atTemperature(s.slots[2], s.time))
  tick(s, 9)
  assert.equal(s.staff.served, 1)
  assert.equal(s.ledger.flows.售茶, 1200)
})
test('双份暖珠不另加糖，糖泵空着也能热杯，读档后按实量收款并记住口味', () => {
  let s = beforeOpening()
  s.book.seed = 3
  s.syrup.left = 0
  const use = (id, h = 0) => act(s, id, h)
  use('上架warmBoba')
  use('接单开关')
  tick(s, 27)
  use('接单开关')
  const need = prepDemand(s)
  assert.deepEqual(
    [need.pearls, need.sugar, need.tea, need.milk],
    [2, 0, 150, 130],
  )
  use('取杯')
  use('标签机')
  assert.match(quickReference(s)[0].detail, /不另加糖 0 泵.*跳过糖泵/)
  use('珍珠锅')
  use('珍珠锅')
  use('鲜奶', 1)
  use('鲜奶')
  assert.notEqual(guide(s)[0], '糖泵')
  use(1)
  use('茶阀')
  tick(s, 150 / 80)
  use('茶阀')
  tick(s, 3)
  s = restore(structuredClone(s))
  tick(s, 7)
  use(1)
  use('封杯')
  const c = s.hands[0]
  assert.equal(errorFor({ ...c, sugar: 1 }, c.label, s.time), '糖量不对')
  assert.equal(errorFor(c, c.label, s.time), '')
  use('出餐')
  assert.equal(s.ledger.flows.售茶, 1200)
  assert.equal(s.book.people.小区保安.sugar, 0)
})
