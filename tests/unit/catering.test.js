import test from 'node:test'
import assert from 'node:assert/strict'
import { career } from '../../tools/sim/simulate-career.mjs'
import { financed } from '../../tools/sim/simulate-finance.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { proposal, invitation, officeClock, followUp } from '../../src/office.js'
import { prepDemand } from '../../src/prep-screen.js'
import { chase } from '../../src/century.js'
import { refundable } from '../../src/cash.js'
import { fruitRow } from '../../src/stage-guide.js'
import { rush } from '../../tools/sim/simulate-guided-rush.mjs'
import { aisleWalk } from '../../tools/sim/simulate-aisle.mjs'
import { scoreCentury } from '../../src/century.js'

const firstWeek = career({ firstPace: 2 }).s
const eighth = financed(false, 25, firstWeek).s
const ninth = financed(false, 25, eighth).s

function invited(take) {
  const s = restore(structuredClone(ninth))
  act(s, '次日', 0)
  act(s, '小叶接' + take, 0)
  return restore(structuredClone(s))
}

test('两场会场百杯都按点交齐，送餐组带着两张旧单来。拆单改备料，不改发车时间', () => {
  assert.equal(proposal(firstWeek).hallFrom, undefined)
  assert.equal(proposal(eighth).hallFrom, 8)
  assert.equal(proposal(ninth).referredBy, 8)
  for (const take of [5, 30, 100]) {
    const s = invited(take)
    const text = invitation(s, proposal(s)).join(' ')
    assert.match(text, /会场 #8、#9.*全去冰.*720 秒内交齐 · 960 秒撤单/)
    assert.match(text, /上单 [0-9]+ 秒交 100 杯，平均 .* 秒[/]杯/)
    const need = prepDemand(s)
    assert.deepEqual(
      [need.cups, need.tea, need.fruit, need.ice],
      [take, take * 300, take, 0],
    )
    tick(s, 23)
    act(s, '接单开关', 0)
    act(s, '接单开关', 0)
    const o = s.book.queue[0]
    assert.equal(o.due, 983)
    assert.equal(o.ice, false)
    assert.equal(s.printer.roll.filter((l) => l.ice === false).length, take)
    assert.match(officeClock(s).title, /全去冰.*960 秒发车/)
    if (take === 100) assert.match(chase(s, o), /送餐组去冰.*首次计时/)
    act(s, '收备料款' + o.id, 0)
    assert.equal(refundable(s.ledger.advance), take * 200)
    tick(s, 720.1)
    assert.equal(officeClock(s).risk, true)
    assert.match(officeClock(s).note, /已久等，赶车每杯/)
    tick(s, 240)
    assert.equal(s.ledger.missed, take)
    assert.equal(refundable(s.ledger.advance), 0)
    assert.equal(proposal(s).catering, undefined)
    assert.equal(proposal(s).qty, take === 100 ? 30 : take === 30 ? 5 : 1)
  }
})

test('送餐组与年会分榜，员工不提冰，交齐后会场恢复正常冰', () => {
  const { s, d } = financed(false, 25, ninth)
  assert.equal(d.cups, 100)
  assert.equal(d.staffIce ?? 0, 0)
  assert.ok(ninth.history[0].staffIce >= 100)
  assert.equal(d.missed + d.errors + d.spilled, 0)
  assert.ok(d.century.record)
  assert.equal(d.century.previous, undefined)
  assert.equal(s.calls.centuries['送餐组去冰 · 阿满＋小禾'].day, 10)
  assert.deepEqual(
    s.calls.centuries['阿满＋小禾'],
    ninth.calls.centuries['阿满＋小禾'],
  )
  act(s, '次日', 0)
  assert.equal(prepDemand(s).ice, 100)
})

test('会场满意但超过车次要求不转介，临界交付可以转介，失约不累计', () => {
  for (const [elapsed, good, eligible] of [
    [720, true, true],
    [720.01, true, false],
    [600, false, false],
  ]) {
    const s = restore(structuredClone(eighth))
    act(s, '次日', 0)
    act(s, '接单开关', 0)
    const o = s.book.queue[0]
    o.left = 0
    s.time = o.start + elapsed
    followUp(s, o, good)
    assert.equal(!!proposal(s).catering, eligible)
    assert.equal(proposal(s).hallFrom, undefined)
  }
})

test('拒绝送餐组不出签、不预收，不把去冰偏好带给散客', () => {
  const s = invited(0)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue.length, 0)
  assert.equal(s.printer.roll.length, 0)
  assert.equal(s.ledger.advance, undefined)
  assert.deepEqual(proposal(s), { qty: 1, take: 1 })
})


test('临期瓜有整排泵和接杯人可走批量路线，机器缺茶、错排、占位或不足一分钟回退', () => {
  const walk = aisleWalk()
  let ready
  const result = rush(
    100,
    'auto',
    1.8,
    true,
    0,
    true,
    undefined,
    false,
    undefined,
    {
      initial: invited(100),
      rehire: true,
      prepare: true,
      walk,
      stage: 'left',
      sweepSeconds: 0.22,
      observe(s, id) {
        if (!ready && id === '瓜盆' && s.fruitDates[0] - s.time <= 120)
          ready = structuredClone(s)
      },
    },
  )
  assert.ok(ready)
  assert.ok(result.served > 50)
  assert.equal(result.errors, 0)
  const row = (s) => fruitRow(s, s.book.queue[0], 'left')?.[0]
  assert.equal(row(ready), '瓜盆')
  for (const change of [
    (s) => (s.book.accepting = true),
    (s) => s.book.queue.push({id: 999, left:1}),
    (s) => (s.staff.active = false),
    (s) => (s.staff.assignment = 1),
    (s) => (s.slots[8] = {}),
    (s) => (s.fruitDates[0] = s.time + 60),
    (s) => (s.tea = s.jug.dock.tea = 0),
    (s) => (s.jug.dock.until = s.time + 30),
  ]) {
    const s = structuredClone(ready)
    change(s)
    assert.equal(row(s), undefined)
  }
})

test('去冰百杯过了装车线才交齐，不刷新送餐组纪录', () => {
  const log = {}
  const d = {
    net: 1000,
    century: {
      crew: '送餐组去冰 · 单人',
      catering: true,
      timely: false,
      splits: [100, 300, 600, 800],
    },
  }
  scoreCentury(log, d)
  assert.equal(d.century.reason, '装车久等')
  assert.deepEqual(log.centuries, {})
})
