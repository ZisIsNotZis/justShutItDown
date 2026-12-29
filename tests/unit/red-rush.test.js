import { openingNote } from '../../src/opening-note.js'
import { guide } from '../../src/guide.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { waterBill } from '../../src/boiler.js'
import { fresh, act, tick, operate, restore } from '../../src/shop.js'
import {
  prepDemand,
  batchLines,
  prepReport,
  plannedWater,
} from '../../src/prep-screen.js'
import { shortageReport, quoteLines } from '../../src/rack.js'
import { redRush } from '../../tools/sim/simulate-red.mjs'
import { room, command } from '../../src/coop.js'
import { pairDoseStamp } from '../../src/paired-dose.js'

function reserve(pattern) {
  const s = fresh()
  s.prepPage = 'gross'
  s.book.off.melon = true
  s.book.off.blackMilk = s.book.off.blackPearl = false
  s.book.people = {
    小区保安: {
      back: s.day,
      reservedFrom: 4,
      drink: 'blackMilk',
      visits: 4,
      streak: 4,
      copies: 1,
      party: Array.from(pattern, (k) => ({
        drink: k === 'M' ? 'blackMilk' : 'blackPearl',
        sugar: 0,
        ice: false,
      })),
    },
  }
  return s
}
test('同样两升红茶，交替出杯需三壶，按款集中只泡两壶，用水和投包实付一致', () => {
  for (const [order, n] of [
    ['MPMPMPMPP', 3],
    ['MMMMPPPPP', 2],
  ]) {
    const s = reserve(order)
    const demand = prepDemand(s)
    assert.equal(demand.black, 2000)
    const plan = prepReport(s).batch
    assert.equal(plan.redPots, n)
    assert.equal(plan.redSpare, 1000 * n - 2000)
    assert.equal(plannedWater(s), plan.bags + n)
    assert.match(batchLines(plan)[0], new RegExp('红茶 ' + n + ' 壶'))
    const report = shortageReport(s, demand, 3)
    assert.equal(report.quote.prep.tea, n * 200)
    assert.equal(report.quote.prep.water, 8 * (plan.bags + n))
    assert.match(
      quoteLines(report).join(' '),
      new RegExp('红茶需 ' + n + ' 包'),
    )
    act(s, '烧水机', 0)
    tick(s, plannedWater(s) * 2)
    assert.equal(waterBill(s), report.quote.prep.water)
    for (let i = 0; i < n; i++) {
      act(s, '红茶包', 0)
      act(s, '泡红茶', 0)
      tick(s, 12)
      act(s, '泡红茶', 0)
      if (i + 1 < n) {
        act(s, '洗红壶', 0)
        act(s, '倒掉', 0)
        act(s, '清洗站', 0)
        tick(s, 4)
      }
    }
    assert.equal(-s.ledger.flows.红茶滤包, report.quote.prep.tea)
    s.redStock.count = 0
    assert.equal(shortageReport(s, demand, 3).red.gap, n)
    act(s, '红茶包', 0)
    assert.equal(shortageReport(s, demand, 3).red.gap, 0)
  }
})
function pair() {
  const s = reserve('MP')
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  act(s, '烧水机', 0)
  tick(s, 2)
  act(s, '红茶包', 0)
  act(s, '泡红茶', 0)
  tick(s, 12)
  act(s, '泡红茶', 0)
  for (const h of [0, 1]) act(s, '取杯', h)
  act(s, '双贴卷', 0)
  return s
}
test('右手珍珠款先接，左手鲜奶随后，重复空格与中途重载不重扣', () => {
  let s = pair()
  assert.match(operate(s, '双杯红茶', 0), /左 250 ml · 右 200 ml/)
  tick(s, 0.34)
  assert.ok(s.hands[1].tea > 0)
  assert.equal(s.hands[0].tea, 0)
  operate(s, '双杯红茶', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 2)
  assert.deepEqual(
    s.hands.map((c) => c.tea),
    [250, 200],
  )
  assert.equal(s.blackPot.ml, 550)
})
test('单侧手脏、壶底不够、来不及出完或旧指令均不多扣', () => {
  for (const scenario of ['手脏', '壶底', '余期']) {
    const s = pair()
    if (scenario === '手脏') s.clean.hands[0] = true
    if (scenario === '壶底') s.blackPot.ml = 300
    if (scenario === '余期') {
      delete s.book.queue[0].pickupAt
      s.blackPot.until = s.time + 1
    }
    const before = s.blackPot.ml
    operate(s, '双杯红茶', 0)
    assert.equal(s.blackPot.ml, before - 200, scenario)
  }
  const s = room(pair())
  const id = '双杯红茶'
  Object.assign(s.positions[0], { x: -2, z: 2 })
  const twinStamp = pairDoseStamp(s, id)
  operate(s, '接红茶', 0)
  assert.match(command(s, 0, { id, h: 0, twinStamp }), /重新对杯/)
  assert.equal(s.blackPot.ml, 750)
})
test('同一预订十二杯从开早到交齐，四种分工均按签扣料、没有退单', () => {
  for (const delegate of [false, true])
    for (const paired of [false, true]) {
      const x = redRush({ delegate, paired, rolling: true, pads: 3 })
      assert.equal(x.served, 12)
      assert.equal(x.sales, 9200)
      assert.equal(x.lifted, Number(delegate))
      assert.ok(Math.abs(x.tea - 600) < 1e-6)
      assert.equal(x.red + x.waste + x.errors, 0)
    }
})

test('只订红茶，按预订烧一升，开早跟单不会把唯一一升投到茉莉桶', () => {
  const s = reserve('MMMM')
  assert.match(openingNote(s), /待泡红茶/)
  assert.doesNotMatch(openingNote(s), /待泡茶/)
  act(s, '烧水机', 0)
  act(s, '按单烧水', 0)
  assert.equal(s.boiler.limit, 1)
  for (let i = 0; i < 20 && s.phase === 'prep'; i++) {
    const [id, line] = guide(s)
    assert.ok(!['小茶包', '泡茶', '茶包'].includes(id), line)
    if (id) act(s, id, Number(line.includes('右键')))
    tick(s, 0.5)
  }
  assert.equal(s.blackPot.ml, 1000)
  assert.equal(s.ledger.water, 1)
  assert.equal(s.phase, 'service')
})
