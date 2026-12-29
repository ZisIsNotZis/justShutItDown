import { bagPurchasePlan } from '../../src/bag-stock.js'
import { cupPurchasePlan, drawCups } from '../../src/cup-stock.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { prepReport, prepDemand, compareOrders } from '../../src/prep-screen.js'
import { command, room } from '../../src/coop.js'
import { classOrder, runSports, sportsMorning } from '../../tools/sim/simulate-sports.mjs'
import { resetStations } from '../../src/simulate-prep.js'
import { shortageReport } from '../../src/rack.js'

function show(s) {
  for (const id of ['装备料屏', '货架感应', '算缺口']) act(s, id, 0)
  return prepReport(s).rows
}
test('备料屏单独不提供库存差额；搭档共用感应，查缺口不改接单和余额', () => {
  const s = room()
  s.money = 80
  act(s, '装备料屏', 0)
  assert.match(act(s, '算缺口', 0), /货架感应/)
  assert.equal(s.prepPage, 'gross')
  s.positions[1].x = 3.35
  command(s, 1, { id: '货架感应', h: 0 })
  act(s, '取杯', 0)
  assert.match(act(s, '算缺口', 0), /空手/)
  const before = structuredClone(s)
  command(s, 1, { id: '算缺口', h: 1 })
  assert.equal(s.prepPage, 'shortage')
  assert.deepEqual(s, { ...before, prepPage: 'shortage' })
  assert.ok(prepReport(s).rows.every((r) => !r.need && !r.packs))
})
test('开早按当天算，隔日计算排除过期前后架和整箱，手持与已开封不进表', () => {
  const s = fresh()
  s.money = 100
  s.book.office = { qty: 100, take: 100 }
  act(s, '取瓜', 0)
  act(s, '存瓜', 0)
  act(s, '订瓜', 0)
  tick(s, 18)
  s.day = 4
  assert.equal(show(s)[2].gap, 16)
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  act(s, '上架melon', 0)
  s.book.office = { qty: 100, take: 100 }
  const r = prepReport(s).rows[2]
  assert.deepEqual(
    [r.need, r.shelf, r.delivery, r.excluded, r.packs, r.next],
    [20, 0, 0, 4, 10, '明退箱'],
  )
  act(s, '小叶接5', 0)
  assert.equal(prepReport(s).rows[2].packs, 1)
  act(s, '下架melon', 0)
  assert.equal(prepReport(s).rows[2].packs, 0)
})
test('在途、收货、手持、入筐四态互斥，三箱收完后再订，部分茶盒只算余量', () => {
  const s = room()
  s.money = 150
  s.leaves = { ...s.leaves, packets: 0, singles: 1, eta: 0, dockBags: 4 }
  s.book.office = { qty: 100, take: 100 }
  const [tea, , fruit] = show(s)
  assert.deepEqual([tea.shelf, tea.delivery, tea.gap, tea.packs], [1, 4, 25, 2])
  assert.equal(fruit.next, '订三箱')
  act(s, '订三箱', 0)
  const row = () => prepReport(s).rows[2]
  assert.deepEqual([row().next, row().delivery, row().packs], ['等到货', 6, 6])
  tick(s, 18)
  assert.equal(row().next, '先腾筐')
  act(s, '取瓜', 0)
  act(s, '取瓜', 1)
  assert.equal(row().next, '搬瓜箱')
  command(s, 1, { id: '收货', h: 0 })
  assert.deepEqual([row().delivery, row().next], [4, '放瓜箱'])
  command(s, 1, { id: '取瓜', h: 0 })
  assert.deepEqual([row().shelf, row().delivery], [2, 4])
})
test('运动会前晚按提示订奶，次晨核算、补第二批，交齐二十四杯且只付两次奶钱', () => {
  const s = classOrder()
  const priorMilk = s.ledger.flows.鲜奶进货
  assert.equal(priorMilk, -1000) // 班群十二杯
  const [tea, milk] = show(s)
  assert.deepEqual([tea.need, tea.shelf, tea.packs], [5, 6, 0])
  assert.deepEqual([milk.need, milk.packs, milk.next], [4, 2, '订奶'])
  act(s, '订奶', 0)
  assert.equal(prepReport(s).rows[1].packs, 1)
  const promise = prepDemand(s)
  act(s, '清锅', 0)
  resetStations(s)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  const u = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(u.day, 6)
  const row = show(u)[1]
  assert.deepEqual([row.delivery, row.packs, row.next], [2, 1, '收奶'])
  assert.deepEqual(prepDemand(u), promise)
  const end = runSports(true, u)
  assert.equal(end.served, 24)
  assert.equal(end.history[0].flows.鲜奶进货 - priorMilk, -1000)
  assert.equal(end.ledger.flows.鲜奶进货, -1000)
})
test('奶盒按预订日筛选，配送柜有临期盒时标明明早要撤货', () => {
  const s = fresh()
  s.phase = 'service'
  s.dairy.shelf = [{ through: 1 }, { through: 2 }]
  s.dairy.dock = [{ through: 1 }, { through: 3 }]
  s.kitchen.milk = 780
  const milk = shortageReport(s, { milk: 2341, tea: 0, fruit: 0, cups: 1 })
    .rows[1]
  assert.deepEqual(
    [milk.need, milk.shelf, milk.delivery, milk.excluded, milk.next],
    [4, 1, 1, 2, '明撤奶'],
  )
})

test('运动会十二袋干珠，取盒在手不计入架上，拆盒后余袋退回继续计入', () => {
  const s = classOrder()
  const dry = () => prepReport(s).rows[3]
  show(s)
  assert.deepEqual(
    [dry().need, dry().shelf, dry().packs, dry().next],
    [12, 4, 2, '订干珠'],
  )
  act(s, '订干珠', 0)
  assert.deepEqual([dry().delivery, dry().packs, dry().next], [4, 1, '等到货'])
  tick(s, 18)
  assert.equal(dry().next, '收干珠')
  act(s, '收干珠', 0)
  assert.deepEqual([dry().delivery, dry().packs, dry().next], [0, 2, '放珠盒'])
  act(s, '干珠架', 0)
  act(s, '收干珠', 0)
  assert.deepEqual(
    [dry().shelf, dry().delivery, dry().packs, dry().next],
    [6, 2, 1, '先腾架'],
  )
})

test('同屏试算不回话不扣钱，实接每档与试算一致；茶盒不预扣，配送不重买', () => {
  const s = classOrder()
  s.book.office = { qty: 100, take: 100 }
  s.dairy.shelf.push({ through: s.day })
  for (const id of ['上架melon', '订三箱', '订奶']) act(s, id, 0)
  assert.deepEqual(compareOrders(s), [])
  show(s)
  const before = structuredClone(s)
  const choices = compareOrders(s)
  assert.deepEqual(s, before)
  assert.deepEqual(
    choices.map((o) => [o.take, o.cups, o.quote.total, o.quote.short]),
    [
      [5, 29, 2000, 0],
      [30, 54, 2000, 0],
      [100, 124, 7600, 2228],
      [0, 24, 2000, 0],
    ],
  )
  assert.deepEqual(
    prepReport(s).rows.map((r) => r.orderCents),
    [0, 1000, 5600, 1000],
  )
  for (const o of choices) {
    const t = structuredClone(s)
    act(t, '小叶接' + o.take, 0)
    assert.equal(prepDemand(t).cups, o.cups)
    assert.deepEqual(prepReport(t).quote, o.quote)
  }
  act(s, '订干珠', 0)
  assert.equal(prepReport(s).quote.total, 7100)
  assert.equal(prepReport(s).quote.short, 2228)
  act(s, '下架melon', 0)
  assert.deepEqual(compareOrders(s), [])
})
test('原有欠款须先抵，预收未抵款按可能退款分开算，退掉后风险清零', () => {
  const s = fresh()
  const demand = { cups: 30, fruit: 30, tea: 9000, milk: 0 }
  const read = () => shortageReport(s, demand).quote
  s.money = -2.35
  assert.equal(read().short, read().total + 235)
  s.book.visits = 3
  s.money = read().total / 100 - 2.35
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  act(s, '收备料款' + s.book.queue[0].id, 0)
  assert.deepEqual([read().short, read().pending, read().risk], [0, 1000, 235])
  tick(s, 201)
  assert.deepEqual([read().short, read().pending, read().risk], [235, 0, 0])
})
test('补齐整箱的实际付款逐笔抵减预算，订茶不扣钱，到货不再计费', () => {
  const s = fresh()
  s.money = 39
  const read = () =>
    shortageReport(s, {
      milk: 3900,
      tea: 30000,
      fruit: 40,
      pearls: 24,
      cups: 100,
    })
  assert.deepEqual(
    read().rows.map((r) => r.packs),
    [1, 1, 3, 1],
  )
  assert.equal(read().quote.total, 3900)
  for (const [id, left] of [
    ['订茶', 39],
    ['订三箱', 15],
    ['订奶', 5],
    ['订干珠', 0],
  ]) {
    act(s, id, 0)
    assert.equal(s.money, left)
    assert.equal(read().quote.total, left * 100)
    assert.equal(read().quote.short, 0)
  }
  tick(s, 25)
  assert.equal(read().quote.total, 0)
  assert.equal(s.money, 0)
})

test('从一只到三百只按实际规格比价，同价不多买', () => {
  for (let n = 0; n <= 300; n++) {
    let best = Infinity,
      extra = Infinity
    for (let cases = 0; cases <= Math.ceil(n / 30); cases++)
      for (let packs = 0; packs <= Math.ceil(n / 10); packs++) {
        const bulk = 30 * cases + 10 * packs
        const cost = 630 * cases + 240 * packs + 30 * Math.max(0, n - bulk)
        if (cost < best) {
          best = cost
          extra = Infinity
        }
        if (cost === best) extra = Math.min(extra, Math.max(0, bulk - n))
      }
    const plan = cupPurchasePlan(n)
    assert.deepEqual([plan.cents, plan.spare], [best, extra], n + ' 只')
  }
})
test('接单试算按已付款空杯抵扣，整件从在途到上架，领出未装单列且不重复报价', () => {
  let s = fresh()
  const read = () =>
    shortageReport(s, { cups: 54, milk: 0, tea: 0, fruit: 0 }).quote
  s.money = 12.3
  assert.deepEqual(read().withCups, {
    total: 1230,
    pending: 0,
    risk: 0,
    short: 0,
  })
  act(s, '订杯', 0)
  assert.equal(s.money, 6)
  assert.equal(read().cups.dock, 30)
  assert.equal(read().withCups.total, 600)
  tick(s, 19)
  act(s, '收杯', 1)
  assert.equal(read().cups.dock, 20)
  assert.equal(read().cups.carried, 10)
  assert.equal(read().cups.gap, 24)
  assert.equal(read().withCups.total, 600)
  act(s, '取杯', 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(read().cups.shelf, 10)
  assert.equal(read().cups.gap, 24)
  assert.equal(read().withCups.total, 600)
  s.ledger.advance = { received: 200, applied: 0, refunded: 0 }
  assert.equal(read().withCups.risk, 200)
  act(s, '取杯', 1)
  assert.equal(read().cups.gap, 25)
  assert.equal(read().withCups.short, 30)
})

test('按试算逐件收货、拆包装架、提杯，柜台实扣和报价相等', () => {
  for (const n of [8, 9, 12, 18, 19, 25, 26, 29, 30, 54, 124, 200]) {
    const s = fresh()
    s.money = 100
    const plan = cupPurchasePlan(n)
    let remaining = n
    const load = () => {
      assert.equal(s.hands[0]?.tool, '整包杯')
      act(s, '取杯', 0)
      assert.equal(s.cupStock, 10)
      const take = Math.min(10, remaining)
      assert.equal(drawCups(s, take), take)
      remaining -= take
    }
    for (let i = 0; i < plan.cases; i++) {
      act(s, '订杯', 0)
      tick(s, 18)
      for (let k = 0; k < 3; k++) {
        act(s, '收杯', 0)
        load()
      }
    }
    for (let i = 0; i < plan.packs; i++) {
      act(s, '整包杯', 0)
      load()
    }
    assert.equal(remaining, plan.loose)
    if (remaining) drawCups(s, remaining)
    assert.equal(s.cupStock || 0, plan.spare)
    assert.equal(s.ledger.cupSupply.cents, plan.cents)
  }
})

test('五杯年会和两杯拍照分袋，原料与杯够而全装袋缺款，拒单同步重算', () => {
  const s = fresh()
  s.money = 150
  s.book.office = { qty: 100, take: 5 }
  s.book.photo = {
    reservedFrom: 1,
    back: s.day,
    party: [
      { drink: 'melon', ice: true },
      { drink: 'melon', ice: false },
    ],
  }
  show(s)
  const read = () => prepReport(s).quote
  assert.equal(read().cups.need, 7)
  assert.equal(read().bags.need, 3)
  s.money = read().withCups.total / 100
  assert.equal(read().withCups.short, 0)
  assert.equal(read().packed.short, 75)
  const offer = compareOrders(s).find((o) => o.take === 0)
  assert.equal(offer.quote.bags.need, 1)
  assert.equal(offer.quote.packed.total, offer.quote.withCups.total + 25)
  assert.equal(read().bags.need, 3)
})
test('撑袋架整件与散袋比价，架上未付款的袋子要先用，预付袋从订到装不重复扣', () => {
  let s = fresh()
  s.money = 150
  const read = (n) => bagPurchasePlan(s, n)
  assert.equal(read(31).cents, 775)
  act(s, '撑袋架', 0)
  assert.equal(read(12).cases, 0)
  assert.equal(read(13).cases, 1)
  assert.equal(read(31).cents, 575)
  assert.equal(read(33).cases, 2)
  act(s, '订袋', 0)
  assert.equal(s.ledger.flows.打包袋, -300)
  assert.equal(read(31).cents, 275)
  tick(s, 19)
  act(s, '收袋', 0)
  assert.equal(read(31).dock, 10)
  act(s, '撑袋架', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(read(31), {
    need: 31,
    paid: 10,
    carried: 0,
    dock: 10,
    cases: 0,
    loose: 11,
    cents: 275,
    spare: 0,
  })
  assert.equal(read(5).cents, 0)
  s = fresh()
  s.money = 150
  for (const id of ['撑袋架', '整摞袋', '撑袋架']) act(s, id, 0)
  assert.equal(read(13).cases, 0)
  assert.equal(read(13).cents, 325)
  assert.equal(read(23).cents, 550)
})

test('员工代操作不会重复抵扣，手中散袋与已拆杯不冲减后续采购', () => {
  const s = room()
  s.money = 500
  for (const id of ['撑袋架', '请店员', '请备料员']) act(s, id, 0)
  s.staff.hands[0] = { tool: '袋摞', paid: true, count: 10 }
  s.prepper.hands[0] = { tool: '整包杯', count: 10 }
  s.hands[0] = { tool: '五连杯', count: 5, stocked: 5 }
  s.partner.hands[0] = { tool: '袋摞', count: 10 }
  for (const who of [s, s.staff, s.prepper]) {
    s.hands = who.hands
    const { cups, bags } = shortageReport(
      s,
      { cups: 54, milk: 0, tea: 0, fruit: 0 },
      21,
    ).quote
    assert.equal(cups.gap, 44)
    assert.equal(bags.cents, 275)
  }
})

test('拆单前比较运动会与送餐车，开门后用实际票据逐项核对久等和撤单线', () => {
  const s = sportsMorning()
  s.book.office = { qty: 100, take: 100, catering: true }
  act(s, '上架melon', 0)
  show(s)
  const plain = compareOrders(s)
  assert.equal(plain[2].pace.target.cups, 124)
  assert.equal(plain[2].pace.seconds, undefined)
  act(s, '快档接单', 1)
  const snapshot = structuredClone(s)
  const choices = compareOrders(s)
  assert.deepEqual(s, snapshot)
  for (const {take, cups, pace} of choices) {
    const t = restore(structuredClone(s))
    act(t, '小叶接' + take, 0)
    act(t, '接单开关', 0)
    let count = 0
    const points = t.book.queue.map(o => {
      count += o.qty
      return {guest: o.guest, cups: count, due: o.due - t.time,
        until: (o.pickupAt ?? o.start) + (o.due - (o.pickupAt ?? o.start)) * 0.75 - t.time}
    })
    assert.equal(cups, count)
    assert.deepEqual(pace.missed, points.find(x => x.cups * 12 >= x.due))
    assert.deepEqual(pace.late, points.find(x => x.cups * 12 > x.until))
    const slack = x => x.until - x.cups * 12
    assert.equal(slack(pace.target), Math.min(...points.map(slack)))
  }
})

test('开门后恰好赶上久等线仍算及时，发车瞬间才交已来不及', () => {
  const s = sportsMorning()
  s.book.office = { qty: 100, take: 100, catering: true }
  act(s, '上架melon', 0)
  show(s)
  const project = seconds => {
    s.book.secondsPerCup = seconds
    return compareOrders(s)[2].pace
  }
  assert.equal(project(720 / 124).late, undefined)
  assert.equal(project(7).late.cups, 124)
  assert.equal(project(7).missed, undefined)
  assert.equal(project(960 / 124).missed.cups, 124)
})
