import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, fresh, deliveredShop, restore } from '../../src/shop.js'
import {
  ingredients,
  rawCounts,
  riskHint,
  showIngredients,
} from '../../src/ingredient-value.js'
import { checkoutHint, closingGuide } from '../../src/closing-guide.js'
import { room, command } from '../../src/coop.js'
import { heatWater } from '../../src/simulate-prep.js'

const use = (s, ...ids) => ids.forEach((id) => act(s, id, 0))
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function morning() {
  const s = fresh()
  s.money = 160
  s.ledger.opening = 16000
  use(
    s,
    '装备料屏',
    '货架感应',
    '订小奶',
    '打烊',
    '次日',
    '打烊',
    '次日',
    '打烊',
    '次日',
  )
  assert.equal(s.day, 4)
  return reload(s)
}

test('收奶柜到期值只计已付。拿走、放架、开盒、过夜撤货、周账无重复', () => {
  const s = morning()
  assert.equal(ingredients(s).value, 600)
  assert.match(checkoutHint(s), /收奶柜小盒奶 ×2 今到期 · 约 ¥6.00/)
  s.rack = false
  assert.ok(!riskHint(s))
  s.rack = true
  use(s, '奶架', '收奶')
  assert.equal(ingredients(s).expense, 0)
  assert.match(riskHint(s), /收奶柜小盒奶 ×1/)
  use(s, '奶架', '鲜奶')
  assert.equal(ingredients(s).expense, 300)
  assert.equal(s.ledger.flows.鲜奶, undefined)
  use(s, '打烊', '次日')
  assert.match(riskHint(s), /已过期，先撤/)
  assert.equal(ingredients(s).expense, 0)
  use(s, '收奶', '收奶')
  assert.equal(ingredients(s).expense, 300)
  assert.ok(!riskHint(s))
  const days = [{ day: s.day, ingredients: ingredients(s) }, ...s.history]
  const rows = []
  showIngredients(
    days,
    0,
    () => {},
    (...x) => rows.push(x),
  )
  assert.ok(
    rows.some(([label, value]) => label === '领用及报废' && value === '¥6.00'),
  )
  assert.equal(s.history[0].ingredients.value, 300)
})
test('首批寄售瓜搬箱不扣钱，已付整瓜放回再洗不重复，瓜上板才计出库', () => {
  let s = deliveredShop(123)
  for (const id of ['收货', '入筐']) {
    act(s, id, 0)
    assert.equal(rawCounts(s).melon, 0)
  }
  use(s, '取瓜', '存瓜', '存瓜', '洗瓜')
  s = reload(s)
  assert.equal(ingredients(s).value, 500)
  tick(s, 4)
  use(s, '洗瓜', '切瓜')
  assert.equal(ingredients(s).expense, 500)
  assert.equal(s.ledger.flows.整瓜, -500)
})
test('整箱和小瓜到货、柠檬筐洗切、备用筐分开算，入刀一颗只出五角', () => {
  const s = fresh()
  use(s, '订瓜', '订小瓜', '上架lemon', '收柠檬')
  assert.equal(ingredients(s).value, 1250)
  tick(s, 25)
  use(s, '收柠檬', '洗瓜')
  tick(s, 3)
  use(s, '洗瓜', '柠檬架', '收柠檬', '切柠檬')
  const a = ingredients(s)
  assert.equal(a.rows.lemon.left, 7)
  assert.equal(a.rows.lemon.expense, 50)
  assert.equal(a.rows.mini.value, 250)
  assert.equal(a.rows.melon.value, 800)
})
test('赊干珠计入在途，双手搬盒不核销，半锅领用后不再扣现金', () => {
  let s = room()
  s.money = 1
  s.dry.count = s.dry.consigned = 0
  const peer = (id) => command(s, 1, { id, h: 0 })
  peer('赊干珠')
  assert.equal(ingredients(s).value, 200)
  tick(s, 18)
  peer('收干珠')
  assert.equal(s.partner.hands[0]?.tool, '干珠盒')
  s = room(reload(s))
  assert.equal(ingredients(s).value, 200)
  peer('干珠架')
  heatWater(s, 2)
  use(s, '珍珠份量', '珍珠锅')
  assert.equal(ingredients(s).expense, 200)
  assert.equal(s.ledger.flows.珍珠, undefined)
})
test('旧账残缺不虚构单价，已用空后次日可重算', () => {
  const s = fresh()
  use(s, '订小奶')
  delete s.ledger.rawLots
  assert.equal(ingredients(reload(s)), undefined)
  use(s, '打烊', '次日')
  assert.ok(ingredients(s).partial)
  s.dairy.dock = []
  use(s, '打烊', '次日', '订小奶')
  assert.equal(ingredients(s).value, 600)
})

test('前架与补筐隔夜，按收尾指路逐筐退货、洗手、核账，不误订新筐', () => {
  let s = fresh()
  s.money = 160
  s.ledger.opening = 16000
  use(s, '装备料屏', '货架感应', '上架lemon', '收柠檬')
  tick(s, 25)
  use(s, '收柠檬', '洗瓜')
  tick(s, 3)
  use(s, '洗瓜', '柠檬架', '收柠檬', '打烊', '次日')
  assert.equal(s.day, 2)
  assert.deepEqual(ingredients(s).alerts.map(x => [x.location, x.loss]), [['前架',200], ['后门',200]])
  use(s, '打烊', '次日', '打烊')
  assert.equal(s.phase, 'prep')
  assert.match(riskHint(s), /前架柠檬 ×4 已过期/)
  for (const id of ['柠檬架', '收柠檬', '收柠檬', '清洗站', '清洗站']) {
    const [target, hint] = closingGuide(s)
    assert.equal(target, id)
    act(s, target, hint.startsWith('左键') ? 0 : 1)
    s = reload(s)
  }
  assert.equal(s.ledger.wasteLemon, 8)
  assert.equal(ingredients(s).expense, 400)
  assert.equal(ingredients(s).paid, 0)
  assert.ok(!riskHint(s))
  use(s, '打烊')
  assert.equal(s.phase, 'closed')
})
