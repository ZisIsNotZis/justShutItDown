import { room, command } from '../../src/coop.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { officeSet, recipe } from '../../src/drinks.js'
import { install } from '../../src/labels.js'
function ready(mixed = false) {
  const s = fresh()
  s.book.visits = 3
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const order = s.book.queue[0]
  if (mixed) {
    order.qty = order.left = 4
    order.items = officeSet()
    install(s)
  }
  tick(s, 1)
  for (let i = 0; i < order.qty; i++) {
    const item = order.items?.[i] ?? order
    const { tea, milk, fruit, pearls } = recipe(item)
    s.hands[1] = {
      tea,
      milk,
      fruit,
      pearls,
      hits: 4,
      lid: true,
      ice: item.ice,
      sugar: item.sugar,
      shakes: 4,
      until: 150,
    }
    act(s, '标签机', 1)
    act(s, i, 1)
  }
  act(s, '打包袋', 0)
  return s
}
test('装袋拒绝未封、跨单、超容量，取回后保留原杯，使用过的袋子不退费', () => {
  const s = ready()
  const c = s.slots[0]
  c.lid = false
  act(s, 0, 0)
  assert.equal(s.slots[0], c)
  c.lid = true
  act(s, 0, 0)
  s.slots[1].label.id++
  assert.match(act(s, 1, 0), /两家/)
  s.slots[1].label.id--
  for (let i = 1; i < 5; i++) act(s, i, 0)
  assert.equal(s.hands[0].cups.length, 4)
  assert.equal(s.slots[4].label.n, 5)
  for (let i = 3; i >= 0; i--) act(s, i, 0)
  assert.equal(s.slots[0], c)
  act(s, '打包袋', 0)
  act(s, '打包袋', 1)
  act(s, '打包袋', 1)
  assert.equal(s.money, 29.75)
})
test('混单中错糖一杯，整袋留手，退杯记一次，重做后按四款价格交齐', () => {
  const s = ready(true)
  s.slots[2].sugar = 2
  for (const i of [1, 3, 0, 2]) act(s, i, 0)
  const t = restore(JSON.parse(JSON.stringify(s)))
  assert.match(act(t, '出餐', 0), /第 3 杯.*糖量不对/)
  assert.match(act(t, '出餐', 0), /第 3 杯得回收/)
  assert.equal(t.ledger.errors, 1)
  assert.equal(t.book.departures, undefined)
  assert.equal(t.served, 0)
  assert.ok(t.book.queue[0].items.every((c) => !c.done))
  assert.equal(t.money, 29.75)
  act(t, 7, 0)
  assert.equal(t.slots[7].tainted, '退杯')
  assert.match(act(t, 7, 0), /检查杯签/)
  act(t, 7, 1)
  act(t, '倒掉', 1)
  act(t, '清洗站', 1)
  tick(t, 1)
  t.hands[1] = {
    tea: 220,
    milk: 130,
    ice: true,
    sugar: 1,
    shakes: 4,
    lid: true,
  }
  act(t, '标签机', 1)
  assert.equal(t.hands[1].label.n, 3)
  act(t, 7, 1)
  act(t, 7, 0)
  act(t, '窗口', 0)
  assert.equal(t.money, 59.75)
  assert.equal(t.book.departures.at(-1).bag, 4)
  assert.equal(t.served, 4)
  assert.equal(t.book.queue.length, 0)
  assert.equal(t.hands[0], null)
})
test('袋中到期不能卖，报废只补印一张，超时作废不补印', () => {
  const s = ready()
  act(s, 0, 0)
  act(s, 1, 0)
  tick(s, 150)
  assert.match(act(s, '出餐', 0), /得回收/)
  act(s, '倒掉', 0)
  assert.equal(s.printer.roll.length, 1)
  assert.equal(s.printer.roll[0].n, 2)
  tick(s, 50)
  assert.ok(s.hands[0].cups[0].label.void)
  act(s, '倒掉', 0)
  act(s, '打包袋', 0)
  assert.equal(s.printer.roll.length, 0)
  assert.equal(s.hands[0], null)
  assert.equal(s.served, 0)
  assert.equal(s.ledger.missed, 5)
})

test('首杯被退，满台直接挑红盖，干净手留袋，换杯后结清', () => {
  let s = ready(true)
  s.slots[2].sugar = 2
  for (const i of [2, 1, 3, 0]) act(s, i, 0)
  // Even a wrong recipe stays unmarked until checked.
  act(s, '袋内取放', 0)
  assert.equal(s.hands[1].label.n, 1)
  act(s, '袋内取放', 0)
  assert.match(act(s, '出餐', 0), /第 3 杯/)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '袋内取放', 0)
  assert.equal(s.hands[1].tainted, '退杯')
  assert.deepEqual(
    s.hands[0].cups.map((c) => c.label.n),
    [2, 4, 1],
  )
  assert.match(act(s, '袋内取放', 0), /新鲜度/)
  act(s, '倒掉', 1)
  assert.match(act(s, '袋内取放', 0), /洗净/)
  act(s, '清洗站', 1)
  tick(s, 1)
  s.hands[1] = {
    tea: 220,
    milk: 130,
    ice: true,
    sugar: 1,
    shakes: 4,
    lid: true,
  }
  act(s, '标签机', 1)
  act(s, '袋内取放', 0)
  assert.equal(s.hands[1], null)
  act(s, '出餐', 0)
  assert.equal(s.served, 4)
  assert.equal(s.money, 59.75)
  assert.equal(s.ledger.errors, 1)
})

test('二号位右手持袋，左手续装和取回，不能动搭档的杯或混入别单', () => {
  const s = room(ready())
  const right = () => command(s, 1, { id: '袋内取放', h: 1 })
  act(s, 0, 0)
  command(s, 1, { id: '打包袋', h: 1 })
  const other = s.partner.hands
  assert.match(right(), /还没装/)
  other[0] = s.slots[1]
  s.slots[1] = null
  right()
  assert.equal(other[0], null)
  const foreign = { lid: true, label: { id: 50, n: 1 } }
  other[0] = foreign
  assert.match(right(), /两家/)
  assert.equal(other[0], foreign)
  other[0] = null
  s.partner.dirty[0] = true
  assert.match(right(), /洗净/)
  s.partner.dirty[0] = false
  right()
  assert.equal(other[0].label.n, 2)
  assert.equal(s.hands[0].cups[0].label.n, 1)
  assert.equal(s.hands[1], null)
})

test('同袋错糖再漏瓜，按杯记录，整袋验收前未补交，超时只结未交杯', () => {
  const s = ready(true)
  s.slots[2].sugar = 2
  s.slots[1].fruit = false
  for (const i of [2, 1, 3, 0]) act(s, i, 0)
  act(s, '出餐', 0)
  assert.equal(s.book.reviews[0].n, 3)
  assert.match(s.book.reviews[0].reason, /太甜/)
  assert.match(s.book.reviews[0].name, /茉莉鲜奶茶 半糖正常冰/)
  act(s, '袋内取放', 0)
  const replacement = {
    ...s.hands[1],
    sugar: 1,
    tainted: undefined,
    label: undefined,
  }
  act(s, '倒掉', 1)
  act(s, '清洗站', 1)
  tick(s, 2)
  s.hands[1] = replacement
  act(s, '标签机', 1)
  assert.equal(s.hands[1].label.n, 3)
  act(s, '袋内取放', 0)
  const t = restore(JSON.parse(JSON.stringify(s)))
  act(t, '出餐', 0)
  assert.equal(t.book.reviews[0].n, 2)
  assert.deepEqual(
    t.book.reviews.map((v) => v.delta),
    [0, -1],
  )
  assert.equal(t.ledger.reputation.退杯, 2)
  assert.equal(t.book.trust, -1)
  assert.equal(t.ledger.errors, 1)
  assert.equal(t.ledger.remade, undefined)
  assert.deepEqual(Object.keys(t.book.queue[0].remakes), ['2', '3'])
  const slips = t.ledger.returnSlips.tickets
  assert.deepEqual(Object.keys(slips).sort(), ['1-2', '1-3'])
  assert.notEqual(slips['1-2'].name, slips['1-3'].name)
  tick(t, 210)
  assert.equal(t.book.queue.length, 0)
  assert.deepEqual(
    t.book.reviews.slice(1).map((v) => v.outcome),
    ['超时未补', '超时未补'],
  )
})

test('同单补签单独撕下，未退杯的签保留，补交时间从首次退杯算起', () => {
  const s = ready()
  const first = s.slots[0]
  first.ice = false
  act(s, 0, 0)
  act(s, '出餐', 0)
  act(s, '袋内取放', 0)
  act(s, '倒掉', 1)
  act(s, '清洗站', 1)
  act(s, 4, 1)
  act(s, '标签机', 1)
  act(s, 4, 1)
  tick(s, 1)
  act(s, '标签机', 1)
  assert.deepEqual(
    s.hands[1].strip.map((l) => l.n),
    [1],
  )
  assert.deepEqual(
    s.printer.roll.map((l) => l.n),
    [5],
  )
  act(s, '标签机', 1)
  for (const ice of [false, true]) {
    tick(s, 2)
    s.hands[1] = { tea: 300, fruit: true, hits: 4, ice, lid: true }
    act(s, '标签机', 1)
    assert.equal(s.hands[1].label.n, 1)
    act(s, '出餐', 1)
    if (!ice) {
      act(s, '倒掉', 1)
      act(s, '清洗站', 1)
    }
  }
  assert.equal(s.served, 1)
  assert.equal(s.ledger.remade, 1)
  assert.equal(s.ledger.errors, 1)
  assert.equal(s.book.trust, -1)
  assert.equal(s.book.reviews[0].outcome, '已补交 · 多等 5 秒')
  assert.equal(s.book.queue[0].left, 4)
})
