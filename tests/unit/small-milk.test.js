import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { shortageReport, quoteLines } from '../../src/rack.js'
import { milkLines } from '../../src/milk-lots.js'
import { cartonVolume } from '../../src/milk-stock.js'
import { week } from '../../src/week.js'
import { resetStations, heatWater } from '../../src/simulate-prep.js'
import { menu } from '../../src/drinks.js'
import { shake } from '../../tools/sim/simulate-foam.mjs'
import { guide } from '../../src/guide.js'
import { room, command } from '../../src/coop.js'
import { readFileSync } from 'node:fs'
import { replayMilk, compareCartons } from '../../tools/sim/simulate-cartons.mjs'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function stock() {
  const s = fresh()
  s.dairy.shelf = []
  s.money = 80
  return s
}
const order = (s, cups) =>
  shortageReport(s, { cups, milk: 130 * cups, tea: 0, fruit: 0 })
test('大小盒是两种整批价格，按杯数选末批；在途和待收抵扣按容量', () => {
  let s = stock()
  for (const [cups, cents, next] of [
    [0, 0, '—'],
    [1, 600, '订小奶'],
    [6, 600, '订小奶'],
    [7, 1000, '订奶'],
    [12, 1000, '订奶'],
    [13, 1600, '订奶'],
    [18, 1600, '订奶'],
    [19, 2000, '订奶'],
  ]) {
    const r = order(s, cups)
    assert.equal(r.rows[1].next, next)
    assert.equal(r.quote.total, cents)
    if (cents === 1600) assert.match(quoteLines(r).join(''), /小奶/)
  }
  act(s, '订小奶', 1)
  tick(s, 10)
  s = reload(s)
  act(s, '订奶', 0)
  assert.equal(s.money, 74)
  assert.equal(order(s, 7).quote.total, 600)
  tick(s, 14)
  assert.equal(order(s, 7).quote.total, 600)
  assert.equal(order(s, 7).rows[1].next, '收奶')
  act(s, '收奶', 1)
  act(s, '奶架', 1)
  assert.equal(order(s, 7).quote.total, 600)
  s.dairy.shelf.push({ through: 4 })
  assert.equal(order(s, 12).quote.total, 0)
  assert.equal(order(s, 13).quote.total, 600)
})
test('小禾收小盒、搬运中读档、收班弃余奶、次晨保留另一盒', () => {
  let s = stock()
  act(s, '请备料员', 0)
  act(s, '订小奶', 0)
  tick(s, 25)
  act(s, '店员收奶', 0)
  tick(s, 2.4)
  assert.ok(s.prepper.hands.every((c) => c.small))
  s = reload(s)
  tick(s, 16)
  assert.equal(s.prepper.milkShelved, 2)
  assert.deepEqual(s.dairy.shelf.map(cartonVolume), [390, 390])
  act(s, '鲜奶', 0)
  assert.equal(s.kitchen.milk, 390)
  assert.equal(s.ledger.flows.鲜奶进货, -600)
  act(s, '打烊', 0)
  assert.equal(s.history[0].wasteMilk, 390)
  const lots = week(s.history).current.milkLots
  assert.equal(lots.smallOrders, 1)
  assert.match(JSON.stringify(milkLines(lots)), /小盒开封/)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  act(s, '鲜奶', 0)
  assert.equal(s.kitchen.milk, 390)
  assert.equal(s.ledger.flows.鲜奶进货, undefined)
})
test('小盒退柜保留离柜时长，超时报废和混柜过期按实际容量，寄售不记损耗', () => {
  const s = stock()
  act(s, '订小奶', 0)
  tick(s, 25)
  act(s, '收奶', 1)
  tick(s, 30)
  act(s, '收奶', 1)
  act(s, '收奶', 0)
  tick(s, 61)
  act(s, '倒掉', 0)
  assert.equal(s.ledger.wasteMilk, 390)
  s.dairy.shelf = [
    { through: 0, small: true },
    { through: 0 },
    { through: 0, consigned: true },
  ]
  act(s, '奶架', 1)
  assert.equal(s.ledger.wasteMilk, 1560)
  assert.equal(s.ledger.milkLots.returned, 1)
})
test('一壶三份刚好装完，再开小盒也不能超装', () => {
  const s = stock()
  act(s, '订小奶', 0)
  tick(s, 24)
  for (const h of [0, 1]) {
    act(s, '收奶', h)
    act(s, '奶架', h)
  }
  act(s, '鲜奶', 0)
  act(s, '定量奶壶', 0)
  for (let i = 0; i < 3; i++) act(s, '鲜奶', 0)
  assert.equal(s.kitchen.milk, 0)
  assert.equal(s.hands[0].count, 3)
  act(s, '鲜奶', 1)
  act(s, '鲜奶', 0)
  assert.equal(s.kitchen.milk, 390)
})

test('同一位老秦只买一杯，实际泡茶交付，大小盒弃奶相差390 ml，柜里各留一盒', () => {
  for (const id of ['订奶', '订小奶']) {
    const s = fresh()
    const a = (id, h = 0) => act(s, id, h)
    a('上架latte')
    for (const key of Object.keys(menu)) if (key !== 'latte') a('下架' + key)
    s.dairy.shelf = []
    a(id)
    tick(s, 24)
    for (const h of [0, 1]) {
      a('收奶', h)
      a('奶架', h)
    }
    a('鲜奶')
    a('接单开关')
    while (!s.book.queue.length && s.time < 200) tick(s, 1)
    a('接单开关')
    heatWater(s, 1)
    a('小茶包')
    a('泡茶')
    tick(s, 8)
    a('泡茶')
    for (const id of ['取杯', '标签机', 1, '茶阀']) a(id)
    tick(s, 2.75)
    for (const id of ['茶阀', 1, '鲜奶', '糖泵', '制冰机', '封杯']) a(id)
    shake(s)
    a('出餐')
    assert.equal(s.ledger.flows.售茶, 900)
    resetStations(s)
    a('打烊')
    assert.equal(s.phase, 'closed')
    assert.equal(s.history[0].wasteMilk, id === '订奶' ? 650 : 260)
    assert.equal(s.history[0].halfLeft ?? 0, id === '订奶' ? 1 : 0)
    assert.equal(s.dairy.shelf.length, 1)
    assert.equal(cartonVolume(s.dairy.shelf[0]), id === '订奶' ? 780 : 390)
  }
})
test('双人抢订不同规格只付第一单，退回原柜仍是小盒', () => {
  const s = room()
  command(s, 1, { id: '订小奶', h: 1 })
  act(s, '订奶', 0)
  tick(s, 24)
  assert.equal(s.ledger.flows.鲜奶进货, -600)
  command(s, 1, { id: '收奶', h: 1 })
  assert.ok(s.partner.hands[1].small)
  command(s, 1, { id: '收奶', h: 1 })
  assert.deepEqual(s.dairy.dock.map(cartonVolume), [390, 390])
})

test('拿杯时空柜，余额不足大盒先提示小盒，真没钱再赊购', () => {
  const s = stock()
  act(s, '上架latte', 0)
  for (const k of Object.keys(menu)) if (k !== 'latte') act(s, '下架' + k, 0)
  act(s, '接单开关', 0)
  while (!s.book.queue.length && s.time < 200) tick(s, 1)
  act(s, '接单开关', 0)
  heatWater(s, 1)
  act(s, '小茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 8)
  act(s, '泡茶', 0)
  for (const id of ['取杯', '标签机', 1, '茶阀']) act(s, id, 0)
  tick(s, 2.75)
  act(s, '茶阀', 0)
  act(s, 1, 0)
  for (const [money, target] of [
    [10, '订奶'],
    [9.99, '订小奶'],
    [6, '订小奶'],
    [5.99, '奶架'],
  ]) {
    s.money = money
    const [id, line] = guide(s)
    assert.equal(id, target)
    assert.match(line, /右键/)
  }
})

test('三班连续开店，大小盒同客序的实收、余货、报废与看板逐格一致', () => {
  const board = readFileSync(
    new URL('../../dashboard.html', import.meta.url),
    'utf8',
  )
  const data = JSON.parse(board.match(/id="milk-runs">([^<]+)/)[1])
  const plans = [1, 3, 6].map((target) => {
    const runs = [false, true].map((small) => replayMilk(target, small, 4))
    const orders = (r) => r.days.map((d) => d.tickets)
    assert.deepEqual(orders(runs[0]), orders(runs[1]))
    return runs.map(({ days, ...r }) => ({
      ...r,
      daily: days.map((d) => d.cups),
    }))
  })
  assert.deepEqual(data, { plans, outcome: compareCartons() })
})

test('混柜按日期和离柜时长轮转，短期大盒排在新小盒前，剩奶壶保留小盒期限', () => {
  let s = stock()
  act(s, '订小奶', 0)
  tick(s, 24)
  act(s, '收奶', 0)
  act(s, '收奶', 1)
  tick(s, 30)
  act(s, '奶架', 0)
  tick(s, 15)
  act(s, '奶架', 1)
  s.dairy.shelf.push({ through: 1, consigned: true })
  s = reload(s)
  assert.deepEqual(
    s.dairy.shelf.map((c) => [cartonVolume(c), c.exposed || 0]),
    [
      [780, 0],
      [390, 45],
      [390, 30],
    ],
  )
  act(s, '鲜奶', 0)
  assert.equal(s.kitchen.milk, 780)
  tick(s, 421)
  act(s, '鲜奶', 0)
  assert.equal(s.kitchen.milk, 390)
  assert.equal(s.kitchen.milkUntil - s.time, 210)
  act(s, '定量奶壶', 0)
  act(s, '鲜奶', 0)
  assert.equal(s.hands[0].until - s.time, 45)
  assert.equal(s.kitchen.milk, 260)
  assert.equal(s.ledger.wasteMilk, 780)
})
test('昨晚订小盒，早上送到，柜满原路退回；同一供应商下一批可换回大盒', () => {
  let s = stock()
  act(s, '订小奶', 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  s = reload(s)
  assert.equal(s.day, 2)
  assert.deepEqual(s.dairy.dock.map(cartonVolume), [390, 390])
  assert.ok(s.dairy.dock.every((c) => c.through === 4))
  s.dairy.shelf = fresh().dairy.shelf
  act(s, '收奶', 1)
  assert.match(act(s, '奶架', 1), /满/)
  act(s, '收奶', 1)
  assert.ok(s.dairy.dock.every((c) => c.small))
  for (let i = 0; i < 2; i++) {
    act(s, '鲜奶', 0)
    act(s, '收奶', 1)
    act(s, '奶架', 1)
    tick(s, 421)
  }
  act(s, '订奶', 0)
  tick(s, 24)
  assert.deepEqual(s.dairy.dock.map(cartonVolume), [780, 780])
  assert.equal(s.ledger.flows.鲜奶进货, -1000)
})
