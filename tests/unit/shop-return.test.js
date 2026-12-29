import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore } from '../../src/shop.js'
import { post, buyEquipment, settle } from '../../src/day.js'
import { liveAccount } from '../../src/live-account.js'
import { shopReturn } from '../../src/shop-return.js'
import { career } from '../../tools/sim/simulate-career.mjs'

test('店里有钱不等于卖茶够付机器，经营款覆盖后再购机需重新挣', () => {
  let s = fresh()
  function end(sales, cost = 0) {
    if (s.phase === 'closed') act(s, '次日', 0)
    if (cost) buyEquipment(s, '测试设备', cost)
    post(s, '售茶', sales)
    const preview = liveAccount(s).shopReturn
    settle(s)
    s = restore(JSON.parse(JSON.stringify(s)))
    assert.deepEqual(s.history[0].shopReturn, preview)
    return preview
  }
  assert.deepEqual(end(1800, 1200), { day: 1, from: 1, net: 1000, cost: 1200 })
  assert.ok(s.money > 0)
  assert.equal(end(1000).since, 2)
  assert.equal(end(800).since, 2)
  assert.equal(end(800, 500).since, undefined)
  assert.equal(end(1400).since, 5)
  for (let i = 0; i < 32; i++) end(800)
  assert.equal(s.history.length, 30)
  assert.deepEqual(s.history[0].shopReturn, {
    day: 37,
    from: 1,
    net: 1800,
    cost: 1700,
    since: 5,
  })
})
test('七天经营累计不计奖金，旧档从连续账起算，跨断档不拼接', () => {
  const { s } = career()
  const [d, ...past] = structuredClone(s.history)
  assert.deepEqual(d.shopReturn, {
    day: 7,
    from: 1,
    net: 125280,
    cost: 5000,
    since: 6,
  })
  const expected = d.shopReturn
  for (const r of [d, ...past]) delete r.shopReturn
  assert.deepEqual(shopReturn(d, past), expected)
  const before = JSON.stringify(past)
  assert.equal(shopReturn(d, [past[0], ...past.slice(2)]).from, 6)
  assert.equal(JSON.stringify(past), before)
  past[1].closing++
  assert.equal(shopReturn(d, past).from, 6)
  past[0].legacy = true
  assert.equal(shopReturn(d, past).cost, 0)
  assert.equal(shopReturn({ ...d, legacy: true }, past), undefined)
})
