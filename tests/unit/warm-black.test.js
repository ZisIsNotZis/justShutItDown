import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { heating, recipe, warmHint, errorFor } from '../../src/drinks.js'
import { quickReference, cardText } from '../../src/handbook.js'
import { foldRows } from '../../src/paper.js'
import { beforeOpening } from '../../tools/warm-boba-fixture.mjs'
import { warmHistory } from '../../tools/sim/simulate-warm.mjs'
import { warmRelay } from '../../tools/sim/simulate-warm-relay.mjs'
import { prepDemand } from '../../src/prep-screen.js'
import { visitorAt } from '../../src/visitors.js'

test('旧档不自动上新，同类热饮共售仍能点到两种茶底，骑手不送暖奶茶', () => {
  const old = fresh()
  delete old.book.off.warmBlackMilk
  delete old.book.off.warmBlackPearl
  const s = restore(old)
  s.book.seed = 91
  const keys = ['warmBlackMilk', 'warmBlackPearl', 'warmBoba', 'warmLatte']
  for (const key of keys) {
    assert.equal(s.book.off[key], true)
    act(s, '上架' + key, 0)
  }
  const seen = new Set()
  for (let n = 3; n < 600; n++) {
    const v = visitorAt(s, n)
    if (keys.includes(v.drink)) {
      assert.ok(!v.ice && !v.rider)
      seen.add(v.drink)
    }
  }
  assert.deepEqual(seen, new Set(keys))
})

for (const double of [false, true])
  test('红壶出茶、热垫读档与同签计费 · ' + (double ? '双珠' : '单珠'), () => {
    let s = beforeOpening(double)
    const use = (id, h = 0) => act(s, id, h)
    use('上架warmBlackPearl')
    use('红茶包')
    use('泡红茶')
    use('接单开关')
    use('限售warmBlackPearl')
    tick(s, 12)
    use('泡红茶')
    tick(s, 15)
    use('接单开关')
    use('取杯')
    use('标签机')
    const label = s.hands[0].label
    assert.equal(s.book.remaining.warmBlackPearl, 0)
    const r = recipe(label)
    const key = quickReference(s)[0].key
    assert.equal(key, double ? 'doubleWarmBlackPearl' : 'warmBlackPearl')
    assert.match(cardText(key, label).flat().join(' '), /别开阀/)
    assert.deepEqual(foldRows(label), [
      ['热饮', double ? '双珠' : '珠'],
      ['红茶', '鲜奶'],
    ])
    for (let i = 0; i < r.pearls; i++) use('珍珠锅')
    use('鲜奶', 1)
    use('鲜奶')
    for (let i = 0; i < label.sugar; i++) use('糖泵')
    assert.match(warmHint(s.hands[0], s.time), /红壶/)
    use('接红茶')
    const until = s.hands[0].until
    assert.equal(s.blackPot.ml, double ? 845 : 800)
    use(1)
    const c = s.slots[1]
    assert.ok(heating(c, s.time))
    for (const change of [
      { black: false },
      { ice: true },
      { milk: 0 },
      { pearls: 0 },
      { tainted: true },
      { lid: true },
    ])
      assert.ok(!heating({ ...c, ...change }, s.time))
    tick(s, 1.5)
    s = restore(JSON.parse(JSON.stringify(s)))
    assert.equal(s.slots[1].heatMix, 0.5)
    tick(s, r.heatSeconds - 1.5)
    use(1)
    use('封杯')
    assert.equal(s.hands[0].until, until)
    assert.equal(errorFor(s.hands[0], label, s.time), '')
    use('出餐')
    assert.equal(s.ledger.flows.售茶, double ? 1300 : 1200)
  })

test('从热饮熟客到第五天对单，三袋冷热双茶底需求分别核算', () => {
  const s = warmHistory('warmBlackPearl', false)
  assert.equal(s.day, 5)
  assert.equal(s.book.people.楼上会计.streak, 4)
  const p = prepDemand(s)
  assert.deepEqual(
    [p.cups, p.tea, p.black, p.milk, p.pearls, p.ice],
    [12, 1760, 620, 1560, 12, 8],
  )
  const run = warmHistory('warmBlackMilk', false)
  act(run, '上架melon', 0)
  assert.equal(prepDemand(run).black, 1000)
})

test('三档节奏下同一张十二杯预约，阿满分工改变操作量，交杯金额和两种茶底守恒', () => {
  for (const pace of [0.3, 0.5, 0.7]) {
    const results = [false, true].map((duty) => {
      let s
      const result = warmRelay(
        true,
        duty,
        pace,
        (state) => {
          s = state
        },
        true,
      )
      assert.equal(result.served, 12)
      assert.equal(s.ledger.errors, 0)
      assert.equal(s.ledger.flows.售茶, 12800)
      assert.equal(s.blackPot.ml, 380)
      assert.ok(Math.abs(s.tea - 1240) < 1e-6)
      return result
    })
    assert.ok(results[1].actions < results[0].actions)
  }
})
