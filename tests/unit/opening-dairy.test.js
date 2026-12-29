import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { room, command } from '../../src/coop.js'
import { sixthMorning } from '../../tools/red-regular.mjs'
import { morningMilk, morningMilkStamp } from '../../src/opening-milk.js'
const day = sixthMorning()
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function team() {
  const s = reload(day)
  for (const id of ['看备料', '请店员', '请备料员', '店员备瓜']) act(s, id, 0)
  act(s, '店员奶糖', 1)
  return s
}
test('同一天开早，保留昨日的收奶柜、净架、现金和预约，边装糖嘴边搬奶，途中续档', () => {
  let s = team()
  assert.deepEqual(morningMilk(s), { id: '收奶', price: 6, gap: 260 })
  assert.match(act(s, '开早订奶', 0), /¥6/)
  tick(s, 1.7)
  assert.equal(s.staff.hands[0]?.tool, '糖嘴')
  assert.equal(s.clean.tip, 'held')
  assert.equal(s.prepper.task, '搬鲜奶')
  s = reload(s)
  tick(s, 8)
  assert.equal(s.clean.tip, undefined)
  assert.equal(s.staff.hands[0], null)
  assert.ok(s.dairy.eta > 0)
  assert.equal(s.prepper.morningMilk, undefined)
  s = reload(s)
  tick(s, 40)
  assert.equal(s.ledger.caseOrders.milk, 600)
  assert.equal(s.prepper.milkShelved, 3)
  assert.equal(s.dairy.shelf.length, 3)
  assert.ok(s.dairy.shelf.filter((c) => c.small).length === 2)
  assert.ok(!s.kitchen.milk)
})
test('阿满走到一半撤派会把净嘴放回，玩家先取也不会复制', () => {
  for (const first of [false, true]) {
    const s = team()
    if (first) act(s, '洗糖嘴', 1)
    tick(s, 1.7)
    if (!first) act(s, '店员奶糖', 1)
    tick(s, 6)
    assert.equal(s.clean.tip, first ? 'held' : 'ready')
    assert.ok(!s.staff.hands.some(Boolean))
    if (!first) act(s, '洗糖嘴', 1)
    assert.equal(s.hands[1]?.washed, true)
    act(s, '糖泵', 1)
    assert.equal(s.clean.tip, undefined)
  }
})
test('开早只派一趟，撤回、开门、下架、真人先买都不能再扣钱', () => {
  for (const change of ['撤回', '开门', '下架', '抢购']) {
    const s = team()
    act(s, '收奶', 0)
    act(s, '奶架', 0)
    act(s, '开早订奶', 0)
    tick(s, 0.3)
    assert.equal(s.prepper.task, '订小盒奶')
    if (change === '撤回') act(s, '开早订奶', 1)
    if (change === '下架') act(s, '下架blackMilk', 0)
    if (change === '开门') act(s, '接单开关', 0)
    if (change === '抢购') act(s, '订奶', 1)
    tick(s, 10)
    assert.equal(s.ledger.caseOrders?.milk, undefined, change)
    assert.equal(s.ledger.flows.鲜奶进货, change === '抢购' ? -1000 : undefined)
    assert.equal(s.prepper.morningMilk, undefined)
  }
})
test('跟单先收柜里大盒，再按缺口提示小盒，J 能推迟', () => {
  const s = reload(day)
  act(s, '看备料', 0)
  act(s, '烧水机', 0)
  const next = (early = true) => guide(s, null, null, true, early)
  assert.equal(next()[0], '收奶')
  for (const id of ['收奶', '奶架']) act(s, id, 0)
  assert.equal(next()[0], '订小奶')
  assert.match(next()[1], /260 ml/)
  assert.notEqual(next(false)[0], '订小奶')
})
test('多人迟到的六元派工不能变成十元授权，已派后缺口变大也不越过上限', () => {
  const s = room(team())
  Object.assign(s.positions[0], { x: 0.75, z: 1.7 })
  const id = '开早订奶',
    packet = { id, h: 0, morningOrder: morningMilkStamp(s, id) }
  const carton = s.dairy.dock.pop()
  assert.match(command(s, 0, packet), /缺口已变/)
  s.dairy.dock.push(carton)
  assert.match(command(s, 0, packet), /¥6/)
  s.dairy.dock.pop()
  tick(s, 10)
  assert.equal(s.ledger.caseOrders?.milk, 600)
})

test('首单要糖才让老板开早取嘴，前面有小叶的无糖单就先开门', () => {
  const s = reload(day)
  s.tea = 3000
  s.teaDate = 300
  s.blackPot = { ready: 0, until: 240, ml: 1000 }
  assert.equal(guide(s)[0], '洗糖嘴')
  s.book.off.melon = false
  s.book.visits = 3
  s.book.contracts = 1
  act(s, '小叶接5', 0)
  s.melon = 5
  s.fruitDates = Array(5).fill(180)
  assert.equal(guide(s)[0], '接单开关')
})

test('常规代订不预支，缺款不赊账，手上和收货柜能补齐就不买', () => {
  const s = team()
  act(s, '店员订奶', 0)
  tick(s, 8)
  assert.equal(s.prepper.milkShelved, 1)
  assert.equal(s.dairy.eta, null)
  s.hands[0] = { tool: '定量奶壶', until: 100, count: 2 }
  assert.equal(morningMilk(s), undefined)
  s.hands[0] = null
  s.money = 5.99
  assert.equal(morningMilk(s).id, '缺款')
  act(s, '开早订奶', 0)
  assert.equal(s.prepper.morningMilk, undefined)
  s.money = 16
  s.dairy.dock.push({ through: s.day, small: true })
  assert.equal(morningMilk(s).gap, 0)
  act(s, '开早订奶', 0)
  tick(s, 10)
  assert.equal(s.ledger.caseOrders?.milk, undefined)
})

test('旧盒占收货柜，先撤货再买大盒，数量不够也不自动续第二趟', () => {
  const s = team()
  s.dairy.dock[0].through = s.day - 1
  s.book.people.跑团老秦.copies = 10
  assert.equal(morningMilk(s).price, 10)
  act(s, '开早订奶', 0)
  tick(s, 75)
  assert.equal(s.ledger.caseOrders?.milk, 1000)
  assert.equal(s.prepper.milkShelved, 2)
  assert.equal(s.dairy.shelf.length, 2)
  assert.ok(morningMilk(s).gap > 0)
})

import { openMilkPlan, prepReport } from '../../src/prep-screen.js'

test('第六天预订，核完第一袋恰好到期的奶不能抵采购，手上壶和柜内分别算', () => {
  const s = team()
  for (const id of ['收奶', '奶架']) act(s, id, 0)
  s.hands[1] = { tool: '定量奶壶', count: 1, until: s.time + 64 }
  Object.assign(s.kitchen, { milk: 130, milkUntil: s.time + 63 })
  assert.equal(morningMilk(s).gap, 130)
  assert.match(prepReport(s).cells[1][2], /临期 130ml/)
  s.kitchen.milkUntil++
  assert.equal(morningMilk(s), undefined)
  tick(s, 1)
  assert.equal(morningMilk(s).gap, 260)
  assert.equal(reload(s).kitchen.milk, 130)
})

test('晚单在前，先给早客留临期的壶奶，不能把剩下的算给晚客', () => {
  const s = team()
  s.hands[0] = { tool: '定量奶壶', count: 2, until: s.time + 80 }
  Object.assign(s.kitchen, { milk: 260, milkUntil: s.time + 120 })
  assert.deepEqual(
    openMilkPlan(s, [
      { at: s.time + 93, need: 390 },
      { at: s.time + 63, need: 130 },
    ]),
    { gap: 130, short: 130 },
  )
})

import { prepDemand } from '../../src/prep-screen.js'
import { ticketGap } from '../../src/ticket-gap.js'
test('十二杯中间一袋不加奶，开门前后都按第三袋核完才算最后四杯', () => {
  const s = team()
  const windows = []
  prepDemand(s, windows)
  assert.deepEqual(windows, [
    { at: 63, need: 520 },
    { at: 69, need: 520 },
  ])
  Object.assign(s.kitchen, { milk: 780, milkUntil: 69 })
  s.dairy.dock = []
  assert.equal(morningMilk(s).gap, 520)
  act(s, '接单开关', 0)
  const gap = (until) =>
    ticketGap(s, s.book.queue, 'milk', 0, [{ amount: 780, until }])
  assert.equal(gap(69), 520)
  assert.equal(gap(70), 260)
  assert.equal(gap(63), 1040)
})

test('百杯鲜奶茶按二十五袋核，提前放好尾号袋后，原先的首袋往后排', () => {
  const s = team()
  const o = {
    id: 12,
    qty: 100,
    left: 100,
    pickupAt: 60,
    due: 3000,
    drink: 'latte',
  }
  s.book.queue = [o]
  const gap = (amount, until) =>
    ticketGap(s, [o], 'milk', 0, [{ amount, until }])
  assert.equal(gap(13000, 135), 520)
  assert.equal(gap(13000, 136), 0)
  const cup = (n) => ({ label: { id: 12, n }, milk: 130, until: 66 })
  s.slots[0] = cup(1)
  s.slots[1] = cup(97)
  assert.equal(gap(0, 0), 13000 - 130)
  s.slots[1] = null
  s.bays.甲位 = { placed: 0, cups: [97, 98, 99, 100].map(cup) }
  assert.equal(gap(0, 0), 13000 - 520)
  assert.equal(gap(780, 67), 13000 - 520 - 520)
})
