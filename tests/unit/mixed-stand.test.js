import { milkPurchase } from '../../src/milk-stock.js'
import { pearlGap } from '../../src/staff-dry.js'
import { orderLine } from '../../src/drinks.js'
import { lastVisit, mixedStand, nextMorning } from '../../tools/mixed-stand.mjs'
import { prepDemand } from '../../src/prep-screen.js'
import { act, tick, restore } from '../../src/shop.js'
import { guide, focusTicket } from '../../src/guide.js'
import assert from 'node:assert/strict'
import test from 'node:test'
function mounted() {
  const s = mixedStand()
  const use = (...ids) => ids.forEach((id) => act(s, id, 0))
  tick(s, 1)
  use('鲜奶', '取杯', '标签机', '加瓜', 1, '茶阀')
  tick(s, 85 / 80)
  if (s.open) use('茶阀')
  use(1, '鲜奶', '糖泵', '制冰机', '搅拌机')
  tick(s, 1)
  use('珍珠锅', '珍珠锅', '接杯架')
  return s
}
test('两岗拼单来自第三次好评，没上架云顶仍订原来四杯，隔日配料按杯计', () => {
  const ordinary = lastVisit(undefined, false).book.people.小区保安
  assert.ok(ordinary.reservedFrom)
  assert.equal(ordinary.party, undefined)
  const s = nextMorning()
  const p = s.book.people.小区保安
  assert.equal(p.event, '夜班拼单')
  assert.equal(p.reservedFrom, 1)
  assert.deepEqual(prepDemand(s), {
    cups: 4,
    tea: 520,
    milk: 520,
    fruit: 2,
    pearls: 6,
    sugar: 4,
    ice: 4,
  })
  act(s, '下架pearlCloud', 0)
  assert.equal(prepDemand(s).cups, 0)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue.length, 0)
})
test('交接前按实际料预判，投料和停机都不能重复计入，阿满暂停会把焦点交还', () => {
  let s = mounted()
  const o = s.book.queue[0]
  assert.match(orderLine(o), /1、3号双份珍珠绵瓜.*2、4号珍珠云顶/)
  const before = JSON.stringify(s)
  for (const continuous of [true, false]) {
    assert.equal(focusTicket(s, continuous).n, 2)
    assert.equal(guide(s, undefined, undefined, continuous)[0], '取杯')
  }
  assert.equal(JSON.stringify(s), before)
  for (const fail of [
    (t) => (t.staff.active = false),
    (t) => (t.staff.collectStand = false),
    (t) => (t.staff.dirty[1] = true),
    (t) => (t.blender.cup.pearls = 1),
    (t) => (t.blender.mix.sugar = 2),
    (t) => (t.blender.mix.until = t.time + 1),
    (t) => (t.blender.cup.until = t.time + 1),
  ]) {
    const t = structuredClone(s)
    fail(t)
    assert.equal(focusTicket(t).n, 1, String(fail))
  }
  tick(s, 3)
  assert.ok(s.blender.flow.stand)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(focusTicket(s).n, 2)
  assert.equal(s.ledger.blends, 1)
  tick(s, 10)
  assert.equal(s.staff.standCups, 1)
  assert.equal(s.ledger.blends, 1)
  assert.equal(s.ledger.autoRinses, 1)
})

test('小禾算奶量，正在倒入、搅打、接回和出架都不用再买，失效才补', () => {
  let s = mixedStand(false, true)
  act(s, '请备料员', 0)
  act(s, '店员订奶', 0)
  assert.ok(s.prepper.milkOrders)
  const use = (...ids) => ids.forEach((id) => act(s, id, 0))
  tick(s, 1)
  use('鲜奶', '取杯', '标签机', '加瓜', 1, '茶阀')
  tick(s, 85 / 80)
  if (s.open) use('茶阀')
  use(1, '鲜奶', '糖泵', '制冰机')
  s.dairy.shelf = []
  s.kitchen.milk = 390
  assert.equal(milkPurchase(s), undefined)
  use('搅拌机')
  assert.equal(milkPurchase(s), undefined)
  tick(s, 1)
  assert.equal(guide(s)[0], '接杯架')
  use('接杯架')
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(milkPurchase(s), undefined)
  for (const invalidate of [
    (t) => (t.blender.cup.label.void = true),
    (t) => (t.blender.mix.until = t.book.queue[0].pickupAt + 3),
    (t) => (t.blender.mix.sugar = 2),
    (t) => (t.kitchen.milk -= 1),
  ]) {
    const t = structuredClone(s)
    invalidate(t)
    assert.equal(milkPurchase(t), '订小奶', String(invalidate))
  }
  tick(s, 3)
  assert.ok(s.blender.flow.stand)
  assert.equal(milkPurchase(s), undefined)
  tick(s, 7)
  assert.equal(s.staff.standCups, 1)
  assert.equal(milkPurchase(s), undefined)
  assert.equal(s.ledger.caseOrders?.milk, undefined)
  s.kitchen.milk -= 130
  tick(s, 12)
  assert.equal(s.ledger.caseOrders?.milk, 600)
  assert.ok(s.dairy.eta > 0)
})

test('同一锅余料只够早客，临期先用，预订不重复占料', () => {
  const s = mixedStand()
  const late = s.book.queue[0]
  const early = {
    id: 99,
    qty: 1,
    left: 1,
    due: late.due,
    drink: 'boba',
    ice: true,
    sugar: 1,
  }
  s.book.queue.push(early)
  s.kitchen.pot.left = 6
  s.kitchen.tray = { stage: 'ready', left: 2, end: s.time - 230 }
  assert.equal(pearlGap(s), 0)
  s.kitchen.pot.left = 5
  assert.equal(pearlGap(s), 1)
  s.book.queue.reverse()
  assert.equal(pearlGap(s), 1)
  s.dairy.shelf = []
  s.kitchen.milk = 260
  s.kitchen.milkUntil = late.pickupAt
  s.hands[0] = { tool: '定量奶壶', count: 3, until: late.pickupAt + 10 }
  assert.equal(milkPurchase(s), '订小奶')
  s.kitchen.milkUntil = late.pickupAt + 4
  assert.equal(milkPurchase(s), undefined)
})
