import test from 'node:test'
import assert from 'node:assert/strict'
import { pair } from '../../tools/mixed-sugar.mjs'
import { act, operate, restore, tick } from '../../src/shop.js'
import { liveAccount, showLiveAccount } from '../../src/live-account.js'
import { afterFinale, localShift } from '../../tools/sim/simulate-neighborhood.mjs'
import { open, serve } from '../../tools/sim/simulate-office.mjs'
import { ticketValue, ticketSupplies } from '../../src/ticket-value.js'
import { equipmentQuote } from '../../src/equipment-quote.js'
import { post } from '../../src/day.js'

function show(a) {
  const rows = []
  const row = (key, value) => rows.push(key + ' ' + value)
  showLiveAccount(a, row, row)
  return rows.join('\n')
}

test('混单已交中段不重算，双份照签，折扣按杯，街坊按基础款合并', () => {
  const mixed = {
    left: 2,
    items: [
      { drink: 'boba', extraPearls: true },
      { drink: 'melon', done: true },
      { drink: 'boba' },
    ],
  }
  const sale = { left: 2, drink: 'latte', suggestion: { discount: 100 } }
  const admin = { admin: true, left: 3, drink: 'melon' }
  assert.deepEqual(ticketValue([mixed, sale, admin], { boba: 1, jasmine: 2 }), {
    cups: 7,
    sales: 5800,
    streetCups: 4,
    streetSales: 3700,
    streetKinds: 3,
  })
})

test('小叶预收后每交一杯少收五元，全交试算不变，退回未交部分不再预估', () => {
  const s = afterFinale()
  act(s, '小叶接5', 0)
  open(s)
  act(s, '收备料款' + s.book.queue[0].id, 0)
  const before = liveAccount(s)
  assert.equal(before.tickets.sales, 3500)
  assert.equal(before.tickets.streetSales, 0)
  assert.match(show(before), /全交再收现钱 ¥25.00/)
  serve(s)
  const partial = liveAccount(s)
  assert.match(show(partial), /全交再收现钱 ¥20.00/)
  assert.equal(
    before.net + before.tickets.sales,
    partial.net + partial.tickets.sales,
  )
  tick(s, 3000)
  const after = liveAccount(s)
  assert.equal(after.pending, 0)
  assert.equal(after.tickets.cups, 0)
  assert.doesNotMatch(show(after), /全交再收现钱/)
})

test('备料屏按在制杯和已占用糖泵扣缺口，奶糖接力中途读档不重扣', () => {
  let s = pair()
  assert.equal(ticketSupplies(s), undefined)
  s.prepPage = 'orders'
  s.kitchen.milk = 780
  s.kitchen.milkUntil = 150
  s.hands[1].pearls = 1
  for (const c of s.hands) {
    c.tea = 220
    c.until = 120
  }
  const before = liveAccount(s)
  assert.equal(before.supplies.cups, 3)
  assert.equal(before.supplies.pumps, 3)
  assert.equal(before.supplies.cost, 120)
  operate(s, '双杯奶糖', 0)
  assert.ok(s.hands[0].nextDose)
  s = restore(JSON.parse(JSON.stringify(s)))
  for (const dt of [0.01, 2]) {
    tick(s, dt)
    const a = liveAccount(s)
    assert.equal(a.supplies.pumps, 0)
    assert.equal(a.supplies.cost, 90)
    assert.equal(a.net - a.supplies.cost, before.net - before.supplies.cost)
  }
  act(s, 3, 0)
  act(s, '取杯', 0)
  assert.equal(ticketSupplies(s).cost, 60)
  act(s, '标签机', 0)
  assert.equal(ticketSupplies(s).cost, 60)
})

test('给设备留钱不等于给回访留钱，一分钱也要单独算，卫生失手不诱导追单', () => {
  const s = localShift(afterFinale())
  assert.match(show(liveAccount(s)), /保住正结余 · 最多再扣 ¥10.35/)
  assert.match(equipmentQuote(s, '装备料屏'), /街坊还差 ¥5.65/)
  post(s, '设备', -1036)
  assert.match(show(liveAccount(s)), /转正至少还差 ¥0.01/)
  s.ledger.street.touches++
  assert.doesNotMatch(equipmentQuote(s, '装备料屏'), /街坊/)
  assert.doesNotMatch(show(liveAccount(s)), /转正至少还差/)
})

test('四杯一袋按单取整，已装与手中空袋不再买，搭档手中预付袋摞只抵一次', async () => {
  const { foldsNeeded } = await import('../../src/pickup.js')
  const { bagPurchasePlan } = await import('../../src/bag-stock.js')
  const s = {
    hands: [{ tool: '打包袋', cups: [] }],
    partner: { hands: [{ tool: '袋摞', paid: true, count: 1 }] },
    bays: { a: { tool: '打包袋', cups: [{ label: { id: 1 } }] } },
    book: {
      queue: [
        { id: 1, admin: true, qty: 9, left: 9 },
        { id: 2, left: 1, riderAt: 0 },
        { id: 3, left: 1, pickupAt: 0 },
        { id: 4, left: 1 },
      ],
    },
  }
  assert.equal(foldsNeeded(s, true), 3)
  assert.equal(foldsNeeded(s, false), 1)
  assert.equal(bagPurchasePlan(s, foldsNeeded(s, true)).cents, 50)
})

test('红茶按每杯整份排壶，已接茶与已投包不重复计，过期尾茶不抵扣', () => {
  const s = pair()
  s.rack = true
  s.prepPage = 'orders'
  const o = s.book.queue.find((o) => o.id === 2)
  s.book.queue = [o]
  o.items = Array.from({ length: 4 }, () => ({ drink: 'hotBlackLemon' }))
  const tea = () => ticketSupplies(s).materials.tea
  assert.equal(tea(), 400)
  s.blackPot = { ml: 1000, ready: s.time + 12 }
  assert.equal(tea(), 200)
  s.blackPot = { ml: 300, until: s.time + 240 }
  assert.equal(tea(), 400)
  for (const c of s.hands)
    Object.assign(c, { tea: 350, black: true, until: s.time + 200 })
  assert.equal(tea(), 200)
  s.blackPot.ml = 700
  assert.equal(tea(), 0)
  s.blackPot.until = s.time
  assert.equal(tea(), 200)
})
