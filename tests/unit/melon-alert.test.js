import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, fresh, openingShop, restore } from '../../src/shop.js'
import { miniHint, melonAlert, preferBasket } from '../../src/melon-lots.js'

test('退掉首批寄售箱时前筐寄存着小瓜，下箱已付清不能再收钱', () => {
  let s = openingShop(1)
  s.day = 4
  act(s, '订小瓜', 0)
  tick(s, 12)
  act(s, '取小瓜', 0)
  act(s, '取瓜', 0)
  assert.ok(s.supply.stockLots[0].mini)
  s.day = 5
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.match(act(s, '收货', 0), /过期退箱/)
  assert.equal(s.supply.consigned, 0)
  act(s, '取瓜', 0)
  act(s, '存瓜', 0)
  act(s, '订瓜', 0)
  tick(s, 18.1)
  act(s, '收货', 0)
  act(s, '取瓜', 0)
  const balance = s.money
  act(s, '取瓜', 0)
  assert.equal(s.hands[0].tool, '整瓜')
  assert.ok(!s.hands[0].mini)
  assert.equal(s.money, balance)
  assert.equal(s.ledger.flows.订瓜, -800)
})
test('订货牌只接已装感应的货架，按实际位置追踪临期瓜', () => {
  const s = openingShop(1)
  s.day = 3
  assert.doesNotMatch(miniHint(s), /到期/)
  s.money = 100
  act(s, '装备料屏', 0)
  act(s, '货架感应', 0)
  assert.match(miniHint(s), /后门瓜箱明到期/)
  act(s, '收货', 0)
  assert.equal(melonAlert(s), undefined)
  act(s, '取瓜', 0)
  assert.match(miniHint(s), /前筐寄售瓜明到期/)
  act(s, '取瓜', 0)
  act(s, '存瓜', 0)
  act(s, '取瓜', 0)
  s.day = 4
  assert.match(miniHint(s), /后架大瓜今到期/)
  s.day = 5
  assert.match(miniHint(s), /后架大瓜已过期/)
})
test('今天到期优先于份量，日期相同按缺口取瓜', () => {
  const s = fresh()
  s.day = 4
  s.supply.mini = { eta: 12 }
  assert.equal(preferBasket(s, '取瓜', 1), false)
  s.supply.mini = { eta: 0, through: 4 }
  assert.equal(preferBasket(s, '取瓜', 2), true)
  assert.equal(preferBasket(s, '取瓜', 3), false)
  s.supply.stockLots[0].through = 5
  assert.equal(preferBasket(s, '取瓜', 3), true)
})
test('小禾不等新瓜，先洗切今天到期的寄售瓜', () => {
  const s = fresh()
  s.day = 4
  s.money = 100
  act(s, '订小瓜', 0)
  for (const id of ['接单开关', '接单开关', '请备料员']) act(s, id, 0)
  act(s, '店员备瓜', 1)
  for (let i = 0; i < 180; i++) tick(s, 0.1)
  assert.equal(s.melon, 5)
  assert.equal(s.supply.mini.eta, 0)
  assert.equal(s.ledger.flows.整瓜, -500)
})
test('小禾付完工资只剩三块五，等已付款的小瓜，不能擅自透支', () => {
  const s = fresh()
  s.day = 4
  act(s, '订小瓜', 0)
  for (const id of ['接单开关', '接单开关', '请备料员']) act(s, id, 0)
  act(s, '店员备瓜', 1)
  assert.equal(s.money, 3.5)
  for (let i = 0; i < 300; i++) tick(s, 0.1)
  assert.equal(s.melon, 2)
  assert.equal(s.supply.stock, 2)
  assert.equal(s.money, 3.5)
})
test('没有可替换的已付瓜，员工停下报缺款，后架补入已付瓜后复工', () => {
  const s = fresh()
  for (const id of ['接单开关', '接单开关', '请备料员']) act(s, id, 0)
  act(s, '店员备瓜', 1)
  s.money = 4
  tick(s, 5)
  assert.match(s.prepper.task, /钱不够/)
  assert.equal(s.supply.stock, 2)
  s.hands[0] = { tool: '整瓜', through: 5, washed: false }
  act(s, '存瓜', 0)
  tick(s, 20)
  assert.equal(s.melon, 5)
  assert.equal(s.money, 4)
  assert.equal(s.supply.stock, 2)
})
