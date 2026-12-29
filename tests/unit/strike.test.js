import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { bets } from '../../src/day.js'
import { lateMessage } from '../../src/reputation.js'
import { chase, printFestival } from '../../src/century.js'
import { festival } from '../../src/orders.js'
import { prepReport, prepDemand } from '../../src/prep-screen.js'
import { runFestival } from '../../tools/sim/simulate-festival.mjs'
import { startShift } from '../../tools/sim/simulate-sports.mjs'
import { handover } from '../../tools/mixed-sugar.mjs'
import { bottleMotion } from '../../src/bottle-motion.js'

function morning() {
  const { s } = runFestival()
  act(s, '次日', 0)
  return s
}
test('五摊好评带来撤场询单，推掉不占柜台，开门后不能追订', () => {
  const s = morning()
  assert.equal(festival(s).confirmed, false)
  assert.equal(prepDemand(s).cups, 0)
  act(s, '接校庆', 0)
  act(s, '下架boba', 0)
  assert.equal(prepDemand(s).cups, 0)
  act(s, '上架boba', 0)
  assert.equal(prepDemand(s).cups, 100)
  act(s, '推校庆', 0)
  startShift(s)
  assert.equal(festival(s), undefined)
  assert.ok(!s.book.queue.some((o) => o.event === '撤场班组'))
})
test('第八天全糖百杯，按泵余量叫一趟车，前后场走动交齐二十五袋', () => {
  const s = morning()
  for (const id of ['接校庆', '装备料屏']) act(s, id, 0)
  assert.equal(prepReport(s).risk, undefined)
  assert.deepEqual(prepDemand(s), {
    cups: 100,
    tea: 21200,
    milk: 13000,
    pearls: 80,
    fruit: 0,
    sugar: 200,
    ice: 60,
  })
  act(s, '货架感应', 0)
  act(s, '算缺口', 0)
  assert.equal(prepReport(s).quote.prep.freight, 100)
  act(s, '看备料', 0)
  assert.match(prepReport(s).risk, /5 个空瓶/)
  const late = runFestival(structuredClone(s), true, 1, false, 'manual', {
    physical: true,
    lateSugar: true,
  })
  const paired = runFestival(structuredClone(s), true, 1, false, 'manual', {
    physical: true,
    pairSugar: true,
  })
  const calls = []
  const result = runFestival(s, true, 1, false, 'manual', {
    physical: true,
    onExchange(state, n) {
      calls.push(n)
      const copy = restore(structuredClone(state))
      copy.prepPage = 'roll'
      const report = prepReport(copy)
      assert.match(report.risk, /第55杯.*30 秒后换 5 瓶/)
      tick(copy, 30)
      assert.match(prepReport(copy).risk, /换糖已到/)
      act(copy, '白糖瓶', 1)
      assert.equal(guide(copy)[0], '糖浆交接')
      for (let i = 0; i < 5; i++) {
        if (i) act(copy, '白糖瓶', 1)
        act(copy, '糖浆交接', 1)
        act(copy, '糖瓶架', 1)
      }
      assert.equal(prepReport(copy).risk, undefined)
    },
  })
  assert.deepEqual(calls, [45])
  assert.equal(late.s.book.reviews[0].wait - result.s.book.reviews[0].wait, 30)
  assert.deepEqual(late.s.history[0].flows, result.s.history[0].flows)
  assert.equal(result.work.actions - paired.work.actions, 6)
  assert.deepEqual(paired.s.history[0].flows, result.s.history[0].flows)
  assert.equal(paired.s.history[0].cups, 100)
  const day = result.s.history[0]
  assert.equal(day.cups, 100)
  assert.match(day.quote, /百杯这局我认输。撤场这 25 袋/)
  assert.equal(result.s.calls.rounds[3].quote, day.quote)
  const lateLedger = structuredClone(day)
  lateLedger.strikeRun.splits[3] = lateLedger.strikeRun.limit + 0.1
  assert.match(bets[3].reply({ ledger: lateLedger }), /站那儿等你/)
  assert.equal(day.festivalRun, undefined)
  assert.equal(day.strikeRun.event, '撤场班组')
  assert.equal(day.strikeRun.splits.length, 4)
  assert.equal(day.strikeRun.splits[3], day.groups[day.strikeRun.id].last.at)
  const lines = []
  printFestival(day.strikeRun, (k, v) => lines.push(k + ' ' + v))
  assert.match(lines[0], /撤场班组 · 久等线 .*提前/)
  assert.match(lines[4], /100 杯.*本段/)
  assert.match(bets[1].reply({ ledger: day }), /撤场一百杯，装了 25 袋/)
  assert.doesNotMatch(bets[1].reply({ ledger: day }), /全校/)
  const order = {
    event: '撤场班组',
    qty: 100,
    left: 3,
    pickupAt: 60,
    due: 2860,
    handoffs: [{ at: 60 }, { at: 2163 }],
  }
  assert.match(chase({ time: 2163 }, order), /撤场班组 · 已久等 3 秒/)
  assert.match(lateMessage(order), /2103 秒.*拆完/)
  assert.equal(day.groups[result.s.book.reviews[0].id].bags, 25)
  assert.equal(day.flows.糖浆加急运费, -100)
  assert.equal(day.flows.糖浆, -2000)
  assert.equal(day.flows.售茶, 98000)
  assert.equal(result.s.book.reviews[0].kind, '好评')
  assert.equal(result.s.syrup.left, 8)
})
test('阿满拿白瓶到交接架，中途读档继续操作，店主先取也不会凭空多换', () => {
  for (const race of [false, true]) {
    let s = handover()
    Object.assign(s.syrup, { left: 0, full: 0, empty: 5 })
    act(s, '加急换糖', 0)
    tick(s, 30)
    act(s, '店员奶糖', 1)
    for (
      let i = 0;
      i < 100 && !(s.staff.task === '白瓶换糖' && s.staff.progress === 4);
      i++
    )
      tick(s, 0.1)
    assert.equal(s.staff.task, '白瓶换糖')
    assert.equal(s.syrup.empty, 4)
    s = restore(structuredClone(s))
    if (race) {
      act(s, '白糖瓶', 0)
      act(s, '糖浆交接', 0)
      act(s, '糖瓶架', 0)
    } else {
      tick(s, s.staff.next - s.time + 0.00001)
      assert.ok(Math.abs(bottleMotion(s, s.staff).y - 0.46) < 0.001)
    }
    for (let i = 0; i < 300 && s.served < 2; i++) tick(s, 0.1)
    assert.equal(s.served, 2)
    assert.equal(s.syrup.empty, 5)
    assert.equal(s.syrup.delivery.left, 4)
    assert.equal(s.syrup.left, 17)
    assert.equal(s.ledger.flows.糖浆加急运费, -100)
  }
})

test('按余签次序找断糖杯，已撕签和无糖杯不重复算', () => {
  const s = morning()
  for (const id of ['接校庆', '装备料屏', '货架感应']) act(s, id, 0)
  startShift(s)
  act(s, '看余签', 0)
  const roll = s.printer.roll
  assert.match(prepReport(s).risk, /第55杯/)
  roll[0].void = true
  assert.equal(prepDemand(s).sugar, 198)
  assert.match(prepReport(s).risk, /第56杯/)
  delete roll[0].void
  const label = roll.shift()
  assert.match(prepReport(s).risk, /第56杯/)
  roll.push(label)
  s.syrup.left = 7
  assert.match(prepReport(s).risk, /第55杯/)
  roll[0].sugar = 0
  assert.match(prepReport(s).risk, /第56杯/)
  act(s, '看备料', 0)
  assert.equal(prepReport(s).risk, undefined)
})

test('撤场全糖百杯跟单，左右排各读档续做，货架感应给配送留出时间', async () => {
  const { rush } = await import('../../tools/sim/simulate-guided-rush.mjs')
  const { earlyExchange } = await import('../../src/syrup.js')
  const base = morning()
  for (const id of ['接校庆', '撑袋架', '整摞袋', '撑袋架']) act(base, id, 0)
  function follow(stage, sensor) {
    const initial = structuredClone(base)
    if (sensor) for (const id of ['装备料屏', '货架感应']) act(initial, id, 0)
    let calls = 0,
      pairs = 0
    const r = rush(100, 'auto', 0.3, true, null, false, null, false, null, {
      stage,
      initial,
      observe(s, id, line) {
        if (line.includes('按住 Q 和 E')) pairs++
        if (id !== '加急换糖') return
        calls++
        if (!sensor) return
        assert.match(line, /换 5 瓶/)
        assert.equal(s.served, 44)
        assert.equal(s.syrup.left, 18)
        for (const alter of [
          (w) => (w.money = 0),
          (w) => w.syrup.empty--,
          (w) => (w.syrup.delivery = { at: w.time + 1, left: 5 }),
          (w) => (w.partner = { hands: [null, { tool: '糖瓶', count: 20 }] }),
          (w) => w.printer.roll.forEach((l) => (l.void = true)),
        ]) {
          const copy = structuredClone(s)
          alter(copy)
          assert.equal(earlyExchange(copy), undefined)
        }
      },
    })
    assert.equal(r.served, 100)
    assert.equal(r.rows, 20)
    assert.ok(r.saved && pairs > 0)
    assert.equal(r.errors + r.missed + r.spilled, 0)
    assert.equal(calls, 1)
    return r
  }
  const control = follow('right', false)
  assert.ok(control.waits.等换糖配送 > 0)
  for (const side of ['left', 'right']) {
    const early = follow(side, true)
    assert.equal(early.waits.等换糖配送, undefined)
    assert.ok(early.t < control.t)
  }
})
