import test from 'node:test'
import assert from 'node:assert/strict'
import { financed, repeatRush } from '../../tools/sim/simulate-finance.mjs'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { liveAccount } from '../../src/live-account.js'
import { equipmentQuote } from '../../src/equipment-quote.js'
import { showPurchases } from '../../src/purchase-slip.js'
import { post, rent } from '../../src/day.js'
import { balance } from '../../src/cash.js'
import { command, room } from '../../src/coop.js'

test('五日积蓄买设备，两条百杯路线不改余额，抵扣只影响购机时点', () => {
  const normal = financed(false),
    pre = financed(true)
  for (const { s, d } of [normal, pre]) {
    assert.equal(d.day, 6)
    assert.equal(d.opening, s.history[1].closing)
    assert.equal(d.cups, 100)
    assert.equal(d.flows.售茶, 70000)
    assert.equal(d.flows.工资, -4800)
    assert.equal(d.flows.设备, -33000)
    assert.equal(
      d.purchases.reduce((n, x) => n + x.cents, 0),
      33000,
    )
    assert.equal(
      d.closing,
      d.opening + Object.values(d.flows).reduce((a, b) => a + b, 0),
    )
    assert.equal(d.credit, undefined)
    const next = restore(JSON.parse(JSON.stringify(s)))
    act(next, '次日', 0)
    assert.equal(next.ledger.purchases, undefined)
    assert.deepEqual(next.history[0].purchases, d.purchases)
    assert.equal(next.money * 100, d.closing)
    assert.ok(next.press.pump && next.auto && next.autoFeed)
  }
  assert.equal(normal.d.closing, pre.d.closing)
  assert.equal(pre.d.pumpFills, 95)
  assert.equal(normal.d.pumpFills, 50)
  for (const { d } of [normal, pre]) {
    assert.equal(d.wasteTea, 0)
    assert.equal(d.flows.茶底, -3000)
  }
  assert.equal(pre.d.advance.applied, 20000)
  assert.ok(normal.metrics.strokes < pre.metrics.strokes)
  assert.ok(normal.d.purchases.at(-1).cups > pre.d.purchases.at(-1).cups)
})
test('购机时所示风险和超时实退能核对，单退与含房租烧水费分开算', () => {
  const s = restore(financed(true).preview)
  const quote = equipmentQuote(s, '五杯锤')
  act(s, '五杯锤', 0)
  const a = liveAccount(s)
  assert.equal(a.pending, 20000)
  assert.ok(
    quote.includes(balance(a.cash - a.pending - rent - a.heat).split(' ')[1]),
  )
  const risk = a.purchases.at(-1)
  tick(s, s.book.queue[0].due + 100 - s.time)
  assert.equal(s.money * 100, risk.cash - risk.pending)
  assert.equal(liveAccount(s).pending, 0)
  assert.equal(s.ledger.advance.refunded, 20000)
  assert.equal(s.ledger.credit.drawn, 9260)
})
test('旧账缺明细仍对平，双人重复安装同一设备只记一次', () => {
  const s = room(fresh())
  s.money = 130
  post(s, '设备', -3000)
  for (const seat of [0, 1]) {
    s.positions[seat].x = -1.4
    command(s, seat, { id: '五杯锤', h: 0 })
  }
  assert.equal(s.ledger.purchases.length, 1)
  assert.equal(equipmentQuote(s, '五杯锤'), '')
  const detail = []
  showPurchases(
    s.ledger,
    () => {},
    (k, v) => detail.push([k, v]),
  )
  assert.deepEqual(detail.at(-1), ['旧账未分项', '¥30.00'])
})

test('逐台购置报价与扣款一致，雇人计入工资，已购开关不再预告扣款', () => {
  const s = fresh()
  s.money = 3000
  const keys =
    '备茶桶 空桶自补 自动提篮 备桶提篮器 装预投仓 定量阀 杯签感应 大口阀 定量壶嘴 读签秤 五杯锤 联动泵 动线屏 当班手环 装备料屏 货架感应 切配机 珍珠搅拌器 珍珠提篮器 急单先印 台上制冰 装洗棒座 读签头 取餐复秤 双列杯架 搅拌机 接杯架 加装洗缸 摇茶机 装压盖 撑袋架 请店员 请备料员 定量奶壶 冰斗 冰斗扩格'.split(
      ' ',
    )
  for (const key of keys) {
    if (key === '冰斗') act(s, '定量奶壶', 0)
    const q = equipmentQuote(s, key),
      before = s.money
    const result = act(s, key, 0)
    assert.ok(s.money < before, key + result)
    assert.ok(q.includes(s.money.toFixed(2)), key + q)
    assert.equal(equipmentQuote(s, key), '', key)
    if (!key.startsWith('请'))
      assert.equal(
        s.ledger.purchases.at(-1).cents,
        Math.round((before - s.money) * 100),
      )
  }
  assert.equal(s.ledger.purchases.length, 34)
  assert.equal(s.ledger.flows.工资, -4800)
  assert.equal(
    s.ledger.purchases.reduce((sum, x) => sum + x.cents, 0),
    -s.ledger.flows.设备,
  )
})

test('连做五班百杯，设备跨日复用，工资逐班结算，同量交付以省工换现金', () => {
  const full = repeatRush(25)
  const base = repeatRush(Infinity)
  for (const [i, day] of full.entries()) {
    assert.equal(day.day, 6 + i)
    assert.equal(day.wages, -4800)
    assert.equal(day.purchases, i === 0 ? -33000 : 0)
    assert.equal(day.net, base[i].net)
    assert.equal(Math.round((base[i].cash - day.cash) * 100), 18400)
    assert.ok(day.actions < base[i].actions)
    assert.equal(day.strokes, i === 0 ? 300 : 400)
    assert.equal(base[i].strokes, 0)
  }
})
