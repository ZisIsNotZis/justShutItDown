import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { week, stockComparison } from '../../src/week.js'
import { week as run } from '../../tools/sim/simulate-velvet.mjs'
import { recordWaste } from '../../src/cup-waste.js'
import { liveAccount } from '../../src/live-account.js'
import { showFruitLoss } from '../../src/fruit-loss.js'
test('撤瓜、手工弃板、倒杯和清缸分开记，试算不提前扣收班余瓜', () => {
  const s = fresh()
  s.melon = 3
  s.fruitDates = [1, 6, 90]
  tick(s, 2)
  act(s, '加瓜', 0)
  act(s, '撤临期瓜', 0)
  s.prep.board = { mini: true, cuts: 3 }
  act(s, '弃板瓜', 0)
  recordWaste(s.ledger, { fruit: true }, {})
  recordWaste(s.ledger, { fruit: true })
  const a = liveAccount(s)
  assert.equal(a.fruitLeft, 1)
  assert.equal(a.wasteFruit, 5)
  assert.deepEqual(a.fruitLoss, {
    counter: 1,
    early: 1,
    board: 1,
    cup: 1,
    blender: 1,
  })
  assert.equal(s.melon, 1)
  assert.equal(s.prep.discarded, 3)
})
test('收班三处余瓜不重复记，周账保留旧日未分项余额', () => {
  let s = fresh()
  s.melon = 2
  s.fruitDates = [200, 200]
  s.prep.catchDates = [150]
  act(s, '打烊', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  const d = s.history[0]
  assert.equal(d.wasteFruit, 3)
  assert.equal(d.closingFruit, 3)
  assert.deepEqual(d.fruitLoss, { counterLeft: 2, catchLeft: 1 })
  const { current } = week([
    d,
    { day: 0, wasteFruit: 6, earlyFruitWaste: 2, closingFruit: 1, flows: {} },
  ])
  const lines = {}
  showFruitLoss(
    current,
    () => {},
    (k, v) => (lines[k] = v),
  )
  assert.deepEqual(lines, {
    收班加瓜台余瓜: '2 份',
    收班接瓜盒余瓜: '1 份',
    提前撤瓜: '2 份',
    '收班余瓜（旧账）': '1 份',
    未分项弃瓜: '3 份',
  })
})
test('跨周对比把瓜款和领用拆开，断账或断批不推算', () => {
  const s = run('both', 540, true, 1, { days: 28 })
  const compare = () => {
    const { current, previous } = week(s.history)
    return stockComparison(current, previous)
  }
  assert.deepEqual(compare(), {
    delta: -8462,
    change: -800,
    adjusted: -9262,
    effects: [{ name: '大瓜', cents: -800 }],
  })
  const d = s.history[7]
  d.ingredients.partial = true
  assert.equal(compare(), undefined)
  delete d.ingredients.partial
  d.ingredients.rows.melon.value += 1
  assert.equal(compare(), undefined)
})
test('每天只剩一份不能合成一次切多，星期内只有一天多切就点明天数', () => {
  const days = Array.from({ length: 7 }, (_, i) => ({
    day: 7 - i,
    wasteFruit: 1,
    closingFruit: 1,
    flows: {},
  }))
  const hints = []
  const check = () =>
    showFruitLoss(
      week(days).current,
      (_, text) => hints.push(text),
      () => {},
    )
  check()
  assert.deepEqual(hints, [])
  days[2].closingFruit = days[2].wasteFruit = 3
  check()
  assert.match(hints[0], /^1 天收班剩了至少三份瓜/)
})
