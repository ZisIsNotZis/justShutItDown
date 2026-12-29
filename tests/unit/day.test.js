import { heatWater } from '../../src/simulate-prep.js'
import { resetStations } from '../../src/simulate-prep.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { clock, cutoff, post } from '../../src/day.js'
import { prepareFive } from '../../src/simulate-prep.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
test('备料不偷跑订单倒计时，开门后才出票', () => {
  const s = fresh()
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 8)
  act(s, '泡茶', 0)
  tick(s, 106)
  assert.equal(s.tea, 3000)
  assert.equal(s.book.queue.length, 0)
  assert.equal(s.printer.roll.length, 0)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].due, 300)
  assert.equal(s.ledger.opened, 120)
  assert.equal(s.printer.roll.length, 1)
})
test('21 点停新单，余单继续，不能重复恢复接单', () => {
  const s = fresh()
  tick(s, cutoff - 2)
  assert.equal(clock(s.time), '20:59')
  act(s, '接单开关', 0)
  tick(s, 2)
  assert.equal(clock(s.time), '21:00')
  assert.equal(s.book.accepting, false)
  act(s, '接单开关', 0)
  assert.equal(s.book.accepting, false)
  assert.equal(s.book.queue.length, 1)
  tick(s, 500)
  assert.equal(s.ledger.missed, 1)
  assert.equal(s.book.serial, 1)
})
test('跨过自动停单点后，大步推进与逐秒执行一致', () => {
  const a = fresh()
  act(a, '接单开关', 0)
  const b = reload(a)
  tick(a, cutoff + 180)
  for (let i = 0; i < cutoff + 180; i++) tick(b, 1)
  assert.deepEqual(a, b)
})
test('日结可恢复且只扣一次租，弃料、退杯材和采购都能对账', () => {
  let s = fresh()
  prepareFive(s)
  act(s, '五连杯', 0)
  act(s, 1, 0)
  act(s, '五连杯', 0)
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 8)
  act(s, '泡茶', 0)
  act(s, '订瓜', 0)
  resetStations(s)
  act(s, '打烊', 0)
  s = reload(s)
  const frozen = structuredClone(s)
  tick(s, 100)
  act(s, '打烊', 0)
  act(s, '取杯', 0)
  assert.deepEqual(s, frozen)
  const d = s.history[0]
  assert.deepEqual(d.flows, {
    整瓜: -500,
    杯材: -30,
    茶底: -300,
    订瓜: -800,
    烧水费: -56,
    房租: -800,
  })
  assert.equal(d.closing, 514)
  assert.equal(d.wasteFruit, 5)
  assert.equal(d.wasteTea, 3000)
  assert.equal(d.closingTea, 3000)
  assert.match(d.quote, /最后这桶.*打烊/)
  assert.deepEqual(d.lastBrew, { litres: 3, drawn: 0, needed: 0, cents: 300 })
  act(s, '次日', 0)
  act(s, '次日', 0)
  assert.equal(s.ledger.opening, d.closing)
  assert.equal(s.day, 2)
  assert.equal(s.supply.eta, 0)
  assert.equal(s.book.accepting, false)
  assert.ok(s.slots[1])
})
test('首日三杯按真实工位制作，经营净额与赌约奖金分列', () => {
  const s = fresh()
  prepareFive(s)
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 8)
  act(s, '泡茶', 0)
  act(s, '接单开关', 0)
  for (let i = 0; i < 3; i++) {
    if (i) tick(s, s.book.next - s.time)
    tick(s, 0.3)
    act(s, '取杯', 0)
    act(s, '标签机', 0)
    act(s, '加瓜', 0)
    for (let j = 0; j < 4; j++) act(s, '暴锤', 0)
    act(s, 1, 0)
    act(s, '茶阀', 0)
    tick(s, 3.75)
    act(s, '茶阀', 0)
    act(s, 1, 0)
    if (s.hands[0].label.ice) act(s, '加冰', 0)
    act(s, '封杯', 0)
    act(s, '出餐', 0)
  }
  act(s, '接单开关', 0)
  resetStations(s)
  act(s, '打烊', 0)
  const d = s.history[0]
  assert.equal(d.net, 346)
  assert.equal(d.flows.赌约奖金, 1200)
  assert.equal(d.closing, 4546)
  assert.equal(s.wins, 1)
  act(s, '次日', 0)
  act(s, '打烊', 0)
  assert.equal(s.wins, 1)
  assert.equal(s.history[1].closing, 4546)
  assert.equal(s.history[0].closing, 3746)
})
test('设备花费只进入现金余额，旧账未分项保留且不凭旧账发奖金', () => {
  const s = fresh()
  post(s, '售茶', 7000)
  act(s, '定量阀', 0)
  act(s, '打烊', 0)
  assert.equal(s.history[0].net, 6200)
  assert.equal(s.history[0].closing, 4200)
  const old = fresh()
  delete old.phase
  delete old.ledger
  old.bill = 10
  old.money = 65
  old.served = 5
  restore(old)
  act(old, '打烊', 0)
  assert.equal(old.history[0].flows.旧档净收支, 2500)
  assert.equal(old.history[0].closing, 5700)
  assert.equal(old.wins, 0)
})

test('开机补满的四角钱足以改变临界赌约，欠水费走同一套欠款账', () => {
  for (const hold of [true, false]) {
    const s = fresh()
    s.served = 3
    post(s, '售茶', 830)
    act(s, '烧水机', 0)
    if (hold) act(s, '补水开关', 0)
    tick(s, 30)
    act(s, '烧水机', 0)
    act(s, '打烊', 0)
    assert.equal(s.history[0].net, hold ? 30 : -10)
    assert.equal(s.history[0].won, hold)
  }
  const s = fresh()
  post(s, '采购', -2200)
  act(s, '烧水机', 0)
  tick(s, 10)
  act(s, '烧水机', 0)
  act(s, '打烊', 0)
  assert.equal(s.money, -0.4)
  assert.equal(s.history[0].credit.drawn, 40)
})
test('没接杯也记阿满做过的补袋和补冰，赢赌约的台词另算', () => {
  for (const [field, expected] of [
    ['sleeves', /补了 3 摞袋/],
    ['iceMoved', /补了 3 份冰/],
  ]) {
    const s = fresh()
    act(s, '请店员', 0)
    s.staff[field] = 3
    act(s, '打烊', 0)
    assert.match(s.history[0].quote, expected)
  }
})

test('阿满确实装了杯，工资超过当班结余时主播按经营净额点评', () => {
  for (const [sales, loss] of [
    [3000, true],
    [4000, false],
    [600, false],
  ]) {
    const s = fresh()
    act(s, '请店员', 0)
    s.staff.packed = 4
    s.served = 4
    post(s, '售茶', sales)
    post(s, '设备', -2400)
    act(s, '打烊', 0)
    const d = s.history[0]
    if (loss) {
      assert.equal(d.net, -200)
      assert.match(d.quote, /阿满装了 4 杯.*24 块.*贴了 2.00 块/)
    } else assert.doesNotMatch(d.quote, /你这老板/)
  }
})
