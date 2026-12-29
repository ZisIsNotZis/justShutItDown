import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, restore, tick, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { disposalHint } from '../../src/cup-waste.js'
import { command, room } from '../../src/coop.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))

test('揭签不报废，实际倒掉退杯才按杯内余量记账，漏加的冰不算损耗', () => {
  let s = fresh()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], { fruit: true, hits: 4, tea: 300, lid: true })
  act(s, '标签机', 0)
  assert.equal(s.ledger.cupWaste, undefined)
  tick(s, 0.3)
  act(s, '标签机', 0)
  assert.match(act(s, '出餐', 0), /退杯/)
  s = reload(s)
  const money = s.money
  act(s, '倒掉', 0)
  act(s, '倒掉', 0)
  assert.equal(s.money, money)
  assert.equal(s.printer.roll.length, 1)
  assert.deepEqual(s.ledger.cupWaste.groups.客退, {
    count: 1,
    tea: 300,
    fruit: 1,
  })
  assert.equal(s.ledger.wasteTea, 300)
  assert.equal(s.ledger.wasteFruit, 1)
  assert.ok(!s.ledger.wasteIce)
})

test('袋中首杯红盖，末杯过期，提示和实际报废一致，双席共用同一本账', () => {
  const s = room()
  s.partner.hands[1] = {
    tool: '打包袋',
    cups: [
      { ...cup(), label: { id: 8, n: 2 }, tea: 320, tainted: '退杯' },
      {
        ...cup(),
        label: { id: 8, n: 3 },
        tea: 180,
        until: 0,
        ice: true,
        milk: 130,
        pearls: 2,
        sugar: 2,
      },
    ],
  }
  assert.match(
    disposalHint({ ...s, hands: s.partner.hands }),
    /右键倒掉末杯 #8-3.*E 先取红盖 #8-2/,
  )
  command(s, 1, { id: '倒掉', h: 1 })
  assert.equal(s.partner.hands[1].cups.length, 1)
  assert.equal(s.ledger.wasteTea, 180)
  assert.equal(s.ledger.wasteMilk, 130)
  assert.deepEqual(s.ledger.milkLoss, { cup: 130 })
  assert.equal(s.ledger.wasteIce, 1)
  assert.equal(s.ledger.wastePearls, 2)
  assert.equal(s.ledger.wasteSugar, 2)
  assert.equal(s.ledger.cupWaste.groups.到期.count, 1)
  s.hands[0] = { ...cup(), tea: 120, label: { id: 7, n: 1, void: true } }
  command(s, 0, { id: '倒掉', h: 0 })
  assert.equal(s.ledger.cupWaste.filled, 2)
  assert.equal(s.ledger.cupWaste.groups.废签.tea, 120)
  assert.equal(s.ledger.wasteTea, 300)
})
test('打烊留杯不提前扣料，隔夜回收才入账，空杯单列', () => {
  let s = fresh()
  s.slots[3] = { ...cup(), tea: 240 }
  act(s, '打烊', 0)
  act(s, '次日', 0)
  act(s, 3, 1)
  assert.doesNotMatch(disposalHint(s), /分茶/)
  act(s, '倒掉', 1)
  act(s, '清洗站', 1)
  act(s, '取杯', 1)
  act(s, '倒掉', 1)
  act(s, '清洗站', 1)
  act(s, '打烊', 1)
  s = reload(s)
  assert.equal(s.history[1].wasteTea, 0)
  assert.equal(s.history[0].wasteTea, 240)
  assert.equal(s.history[0].cupWaste.empty, 1)
  assert.equal(s.history[0].cupWaste.groups.隔夜.tea, 240)
  assert.match(s.history[0].quote, /隔夜/)
})
test('先分茶后倒掉仅算剩余量，过期、封口和污染不建议分茶', () => {
  const s = fresh()
  s.hands[1] = { ...cup(), tea: 300 }
  s.slots[1] = cup()
  assert.match(disposalHint(s), /按 E 分茶/)
  act(s, '分茶1', 1, 0.1)
  act(s, '倒掉', 1)
  assert.equal(s.ledger.wasteTea + s.slots[1].tea, 300)
  for (const x of [
    { lid: true },
    { until: 0 },
    { tainted: true },
    { milk: 130 },
  ]) {
    s.hands[0] = { ...cup(), tea: 200, ...x }
    assert.doesNotMatch(disposalHint(s), /分茶/)
  }
})
