import { bets } from '../../src/day.js'
import { guide } from '../../src/guide.js'
import { cup } from '../../src/prep.js'
import { doubleShift } from '../../tools/sim/simulate-double.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act } from '../../src/shop.js'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { startShift, reload } from '../../tools/sim/simulate-sports.mjs'
import { prepDemand, prepReport } from '../../src/prep-screen.js'
import { festival } from '../../src/orders.js'
test('校庆先询再接，空手答复，漏上架或暂缓不出签，不影响小周原来口味', () => {
  const s = festivalMorning(false)
  assert.equal(festival(s).reservedFrom, 6)
  assert.equal(prepDemand(s).cups, 0)
  act(s, '取杯', 0)
  assert.match(act(s, '接校庆', 0), /空手/)
  for (const action of ['推校庆', '下架jasmine', '下架latte', '下架boba']) {
    const t = reload(s)
    act(t, '接校庆', 1)
    assert.equal(prepDemand(t).cups, 100)
    act(t, action, 1)
    assert.equal(prepDemand(t).cups, 0)
    startShift(t)
    assert.equal(t.printer.roll.length, 0)
    assert.equal(festival(t), undefined)
    assert.equal(t.book.people.一中小周.drink, 'foam')
  }
})
test('运动会好评带来校庆五摊位，按二十杯分组打签，出签前后算料一致', () => {
  const s = festivalMorning()
  const expected = {
    cups: 100,
    tea: 27600,
    milk: 7800,
    pearls: 60,
    fruit: 0,
    sugar: 80,
    ice: 80,
  }
  assert.deepEqual(prepDemand(s), expected)
  startShift(s)
  const t = reload(s)
  t.prepPage = 'roll'
  assert.deepEqual(prepDemand(t), expected)
  assert.equal(t.book.queue[0].event, '校庆')
  assert.match(t.book.queue[0].note, /#6/)
  assert.deepEqual(
    t.printer.roll
      .filter((l) => l.n % 20 === 1)
      .map((l) => [l.drink, l.ice, l.sugar, !!l.extraPearls]),
    [
      ['jasmine', false, 0, false],
      ['jasmine', true, 0, false],
      ['latte', true, 1, false],
      ['boba', true, 1, false],
      ['boba', true, 2, true],
    ],
  )
})
test('新店七天校庆百杯两种茶底流程都收齐二十五袋，续接余茶少弃两升', () => {
  const morning = festivalMorning()
  const result = [false, true].map((tail) => {
    const { s, pots, brews } = runFestival(reload(morning), tail)
    assert.equal(s.served, 100)
    assert.equal(s.ledger.groups[7].bags, 25)
    assert.equal(s.ledger.partyBags, 25)
    assert.match(bets[1].reply(s), /装了 25 袋/)
    assert.match(
      bets[1].reply({ ledger: { ...s.ledger, partyBags: 26 } }),
      /装了 26 袋/,
    )
    assert.equal(s.ledger.flows.打包袋, -625)
    assert.deepEqual(s.bagStock, { left: 15 })
    assert.equal(s.ledger.flows.售茶, 76000)
    assert.equal(s.ledger.missed + s.ledger.errors + s.ledger.spilled, 0)
    assert.equal(s.ledger.flows.订干珠, -2500)
    assert.equal(s.ledger.flows.鲜奶进货, -5000)
    assert.equal(pots, 10)
    assert.equal(brews, 10)
    assert.match(s.book.reviews[0].reason, /五个摊位/)
    assert.equal(s.phase, 'closed')
    return [s.ledger.wasteTea, s.history[0].net]
  })
  assert.deepEqual(
    result.map((r) => r[0]),
    [2400, 400],
  )
  assert.equal(result[1][1] - result[0][1], 216)
})
test('同日赢得年会和运动会复购，次晨两笔百杯各自编号，二百签恢复后备料不重算', () => {
  const { s } = doubleShift()
  act(s, '次日', 0)
  assert.equal(s.day, 7)
  assert.equal(festival(s).confirmed, false)
  assert.equal(prepDemand(s).cups, 100)
  act(s, '接校庆', 0)
  const totals = {
    cups: 200,
    tea: 57600,
    milk: 7800,
    pearls: 60,
    fruit: 100,
    sugar: 80,
    ice: 180,
  }
  assert.deepEqual(prepDemand(s), totals)
  startShift(s)
  const t = reload(s)
  const [office, school] = t.book.queue
  assert.ok(office.admin)
  assert.equal(school.event, '校庆')
  assert.notEqual(office.id, school.id)
  assert.deepEqual(prepDemand(t), totals)
  t.prepPage = 'roll'
  assert.deepEqual(prepDemand(t), totals)
  for (const o of [office, school]) {
    const nums = t.printer.roll.filter((l) => l.id === o.id).map((l) => l.n)
    assert.deepEqual(
      nums,
      Array.from({ length: 100 }, (_, i) => i + 1),
    )
  }
})

test('核袋发现过期时，先放下手里的空杯，再取袋抽出坏杯', () => {
  const s = festivalMorning()
  startShift(s)
  const bad = { ...cup(), label: s.printer.roll.shift(), until: -1, lid: true }
  s.bays.甲位 = { tool: '打包袋', cups: [bad], problem: '第1杯得回收' }
  act(s, '取杯', 0)
  const [pad, hint] = guide(s)
  assert.match(hint, /寄放/)
  act(s, pad, 0)
  assert.equal(guide(s)[0], '甲位')
  act(s, '甲位', 0)
  assert.match(guide(s)[1], /按 Q 取出第 1 杯/)
})
test('校庆百杯同样横向够一米，撑袋架少取放，预付二十只只收五只散袋费', () => {
  const s = festivalMorning()
  act(s, '撑袋架', 0)
  const [manual, front, paid] = ['manual', 'front', 'paid'].map((mode) => {
    const r = runFestival(reload(s), true, 1, false, mode)
    assert.equal(r.s.served, 100)
    assert.equal(r.s.ledger.flows.打包袋, mode === 'paid' ? -425 : -625)
    assert.equal(r.s.opener.used, mode === 'manual' ? 0 : 20)
    return r.work
  })
  assert.ok(front.actions < manual.actions && paid.actions < manual.actions)
  assert.equal(paid.actions, front.actions + 1)
})
test('百杯委托只改变袋费，预付消耗和工资各自对账', () => {
  const morning = festivalMorning()
  for (const id of ['撑袋架', '请店员']) act(morning, id, 0)
  act(morning, '撑袋架', 1)
  const [loose, paid] = [false, true].map((auto) => {
    const s = reload(morning)
    if (auto) act(s, '订袋', 1)
    const { end } = runFestival(s, true, 1, false, 'staff')
    const d = s.history[0]
    assert.equal(d.staffSleeves, 3)
    assert.equal(d.cups, 100)
    assert.equal(d.bagSupply.bought, auto ? 20 : 0)
    assert.equal(d.bagSupply.byStaff, d.bagSupply.bought)
    assert.equal(d.bagSupply.paidUsed, d.bagSupply.bought)
    assert.equal(d.bagSupply.loose, auto ? 5 : 25)
    assert.equal(d.packaging.bags.expense, auto ? 300 : 0)
    assert.equal(d.packaging.bags.value, 0)
    assert.equal(d.flows.打包袋, auto ? -425 : -625)
    assert.equal(d.flows.工资, -2400)
    act(s, '次日', 0)
    assert.equal(s.opener.left, 5)
    assert.equal(s.ledger.bagSupply.paidUsed, 0)
    return { end, closing: d.closing }
  })
  assert.equal(paid.end, loose.end)
  assert.equal(paid.closing - loose.closing, 200)
})
test('校庆按开早试算订三件杯、一包杯和一件袋，收工逐项对上百杯账', () => {
  const s = festivalMorning()
  for (const id of ['撑袋架', '装备料屏', '货架感应', '算缺口']) act(s, id, 0)
  const quote = prepReport(s).quote
  assert.deepEqual(
    [
      quote.cups.need,
      quote.cups.cases,
      quote.cups.packs,
      quote.bags.need,
      quote.bags.cases,
      quote.bags.loose,
    ],
    [100, 3, 1, 25, 1, 5],
  )
  const { s: end } = runFestival(s, true, 1, false, 'paid', {
    cupPlan: quote.cups,
  })
  const { flows, cupSupply, bagSupply } = end.ledger
  const { packaging, ingredients } = end.history[0]
  assert.equal(ingredients.rows.milk.used, 10)
  assert.equal(ingredients.rows.dry.used, 20)
  assert.equal(ingredients.expense, -flows.鲜奶进货 - flows.订干珠)
  assert.equal(ingredients.change, 0)
  assert.equal(packaging.cups.used, 100)
  assert.equal(packaging.cups.expense, 2130)
  assert.equal(packaging.bags.expense, 300)
  assert.equal(packaging.change, 0)
  assert.equal(packaging.expense + 5 * 25, -flows.杯材 - flows.打包袋)
  assert.equal(end.served, 100)
  assert.equal(end.phase, 'closed')
  assert.equal(-flows.鲜奶进货 - flows.订干珠, quote.total)
  assert.equal(-flows.杯材, quote.cups.cents)
  assert.equal(-flows.打包袋, quote.bags.cents)
  assert.equal(quote.packed.total, 10055)
  assert.deepEqual(
    [cupSupply.cases, cupSupply.packs, cupSupply.loose],
    [3, 1, 0],
  )
  assert.deepEqual(
    [bagSupply.bought, bagSupply.paidUsed, bagSupply.loose],
    [20, 20, 5],
  )
})
