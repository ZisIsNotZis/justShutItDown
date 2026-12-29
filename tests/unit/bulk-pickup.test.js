import { timeEstimate } from '../../src/intake.js'
import { guide } from '../../src/guide.js'
import { checkCue } from '../../src/pickup.js'
import { twoBags } from '../../tools/relay-overlap-fixture.mjs'
import { runnerPlaces, queuePlaces } from '../../src/street-path.js'
import { relay, runnerTrips } from '../../src/guests.js'
import { guestHistory } from '../../src/orders.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore, act, tick } from '../../src/shop.js'
import { schedule, groupStatus } from '../../src/pickup.js'
import { install } from '../../src/labels.js'
import { bayHint } from '../../src/packing.js'

function office(level = 2) {
  const s = fresh()
  s.book.visits = 3
  s.book.contracts = level
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 17)
  return s
}
function stage(s, key, count = 4) {
  act(s, '打包袋', 0)
  act(s, key, 0)
  for (let i = 0; i < count; i++) {
    s.hands[1] = { tea: 300, fruit: true, hits: 4, lid: true, ice: true }
    act(s, '标签机', 1)
    act(s, key, 1)
    assert.equal(s.hands[1], null)
  }
}
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
test('百杯分25袋，未核不收款，两位轮流装满，中途读档，每杯只结一次', () => {
  let s = office()
  stage(s, '甲位')
  stage(s, '乙位')
  assert.match(bayHint(s, '乙位'), /等上一袋/)
  assert.match(groupStatus(s, s.book.queue[0]), /台上 8 杯/)
  for (let i = 1; i <= 25; i++) {
    tick(s, 2)
    if (i < 25) assert.deepEqual(relay(s), { age: -1 })
    else assert.equal(relay(s), undefined)
    if (i === 10) s = reload(s)
    assert.equal(s.served, (i - 1) * 4)
    tick(s, 1)
    const key = i % 2 ? '甲位' : '乙位'
    assert.equal(s.bays[key], null)
    assert.equal(s.served, i * 4)
    assert.equal(s.ledger.century.splits.length, Math.floor((i * 4) / 25))
    if (i === 7)
      assert.equal(s.ledger.century.splits[0], s.ledger.groups[1].last.at)
    assert.equal(s.ledger.flows.售茶, i * 2800)
    assert.deepEqual(
      s.ledger.groups[1].last.numbers,
      [1, 2, 3, 4].map((n) => (i - 1) * 4 + n),
    )
    if (i < 25) {
      assert.deepEqual(relay(s), {
        age: 0,
        bag: 4,
        bay: key,
        contents: Array(4).fill('fruit'),
        caps: [1, 2, 3, 4].map((n) => ({ n: (i - 1) * 4 + n, ice: true })),
        text: '#1 ' + key + ' · 已收 ' + i * 4 + '/100 杯',
      })
      if (i === 10) assert.deepEqual(relay(reload(s)), relay(s))
    } else assert.equal(relay(s), undefined)
    if (i < 24) stage(s, key)
  }
  assert.equal(s.ledger.groups[1].bags, 25)
  assert.equal(s.ledger.flows.打包袋, -625)
  assert.equal(s.book.contracts, 3)
  assert.equal(s.book.queue.length, 0)
})
test('尾袋等上一袋核完再收，长步与分步相同，超时只取消未收余杯', () => {
  const s = office(0)
  stage(s, '甲位', 1)
  stage(s, '乙位')
  const t = reload(s)
  const late = reload(s)
  tick(s, 6)
  for (let i = 0; i < 6; i++) tick(t, 1)
  assert.deepEqual(s, t)
  assert.equal(s.served, 5)
  assert.deepEqual(s.ledger.groups[1].last.numbers, [1])
  late.book.queue[0].due = late.time + 6
  tick(late, 8)
  assert.equal(late.served, 4)
  assert.equal(guestHistory(late.book)[1], '4/5杯取消')
  assert.equal(late.ledger.missed, 1)
  assert.equal(late.ledger.flows.售茶, 2800)
  assert.ok(late.bays.甲位.cups[0].label.void)
  assert.equal(late.book.contracts, 0)
})
test('核单中撤走甲袋，乙袋重新计时，错冰整袋不收，另一袋仍可取', () => {
  const s = office()
  stage(s, '甲位')
  stage(s, '乙位')
  s.bays.乙位.cups[2].ice = false
  tick(s, 2)
  act(s, '甲位', 0)
  assert.equal(schedule(s)[0].at, s.time + 3)
  act(s, '甲位', 0)
  tick(s, 3)
  assert.equal(relay(s), undefined)
  assert.match(s.bays.乙位.problem, /第 7 杯/)
  assert.equal(s.served, 0)
  tick(s, 3)
  assert.equal(s.ledger.errors, 1)
  assert.equal(s.served, 4)
  assert.equal(s.bays.甲位, null)
})
test('旧档乱序先交乙袋，从未交签恢复杯号，重复签不能收款或补印', () => {
  const s = office(1)
  stage(s, '甲位')
  stage(s, '乙位')
  const copy = structuredClone(s.bays.乙位.cups[0])
  act(s, '乙位', 0)
  act(s, '窗口', 0)
  const o = s.book.queue[0]
  delete o.handoffs
  delete s.ledger.groups
  const t = reload(s)
  assert.deepEqual(t.book.queue[0].legacyPaid, [5, 6, 7, 8])
  t.hands[0] = copy
  assert.match(act(t, '出餐', 0), /交过/)
  act(t, '标签机', 0)
  assert.ok(!t.printer.roll.some((l) => l.n === 5))
  assert.equal(t.served, 4)
  const rebuilt = reload(t)
  install(rebuilt)
  assert.deepEqual(
    rebuilt.printer.roll.slice(0, 5).map((l) => l.n),
    [9, 10, 11, 12, 13],
  )
})
test('同一帧乙先装满，甲后装满，先到先核，手递散杯不重置满袋计时', () => {
  const s = office()
  stage(s, '乙位')
  stage(s, '甲位')
  tick(s, 2)
  s.hands[1] = { tea: 300, fruit: true, hits: 4, lid: true, ice: true }
  act(s, '标签机', 1)
  act(s, '出餐', 1)
  tick(s, 1)
  assert.equal(s.bays.乙位, null)
  assert.equal(s.bays.甲位.cups.length, 4)
  assert.equal(s.served, 5)
  assert.equal(s.ledger.groups[1].bags, 1)
})
test('最后四杯已拆成两袋，提示手动归并，原签核单只收一次', () => {
  let s = office()
  for (let i = 0; i < 24; i++) {
    stage(s, '甲位')
    tick(s, 3)
  }
  stage(s, '甲位', 1)
  stage(s, '乙位', 3)
  s = reload(s)
  tick(s, 6)
  assert.equal(s.served, 96)
  for (const id of ['甲位', '乙位']) assert.match(bayHint(s, id), /提起甲位/)
  act(s, '甲位', 0)
  act(s, '袋内取放', 0)
  act(s, '乙位', 1)
  tick(s, 3)
  assert.equal(s.served, 100)
  assert.equal(s.ledger.flows.售茶, 70000)
  assert.equal(s.ledger.flows.打包袋, -650)
})
test('一人两袋依次倒数，先取乙袋时跟单不指向甲袋，超时边界不承诺取走', () => {
  const s = office(0)
  const o = s.book.queue[0]
  o.pickupAt = s.time + 4
  stage(s, '甲位', 1)
  stage(s, '乙位')
  const hint = guide(s)
  assert.equal(hint[0], null)
  assert.match(hint[1], /乙位 等人 7秒/)
  tick(s, 5)
  assert.match(guide(s)[1], /乙位 核单 2秒/)
  tick(s, 2)
  assert.equal(s.served, 4)
  assert.match(guide(s)[1], /甲位 核单 3秒/)
  o.due = s.time + 3
  assert.equal(checkCue(schedule(s)[0], s.time), '赶不上取单')
  tick(s, 3)
  assert.equal(s.served, 4)
})
test('提袋中断后按真实检查顺序重排，读档不重计', () => {
  const s = office()
  stage(s, '甲位')
  stage(s, '乙位')
  tick(s, 1)
  const cues = (s) => schedule(s).map((j) => j.key + checkCue(j, s.time))
  assert.deepEqual(cues(s), ['甲位核单 2秒', '乙位排队 5秒'])
  act(s, '甲位', 0)
  act(s, '甲位', 0)
  tick(s, 1)
  assert.deepEqual(cues(reload(s)), ['乙位核单 2秒', '甲位排队 5秒'])
})

test('百杯两袋同客串行核单，第二袋压线会留出重做工时，首袋到账后不重复扣量', () => {
  const s = office()
  act(s, '装备料屏', 0)
  act(s, '按时接单', 0)
  stage(s, '甲位')
  stage(s, '乙位')
  const o = s.book.queue[0]
  assert.equal(timeEstimate(s).packed, 8)
  assert.equal(timeEstimate(s).spare, o.due - s.time - 92 * 25)
  s.bays.乙位.cups[0].until = s.time + 6
  assert.equal(timeEstimate(s).packed, 4)
  assert.equal(timeEstimate(s).spare, o.due - s.time - 96 * 25)
  const t = reload(s)
  tick(t, 3)
  assert.equal(t.served, 4)
  assert.equal(timeEstimate(t).packed, 0)
  assert.equal(timeEstimate(t).spare, o.due - t.time - 96 * 25)
})

test('手递百杯的每次交接保留当杯标签，最后一杯只随主顾离开，读档不重结', () => {
  let s = office()
  for (let i = 1; i <= 100; i++) {
    const h = i % 2
    s.hands[h] = { tea: 300, fruit: true, hits: 4, lid: true, ice: true }
    act(s, '标签机', h)
    const atWindow = i % 3 !== 0
    act(s, atWindow ? '窗口' : '出餐', h)
    assert.equal(s.served, i)
    if (i === 100) break
    const r = relay(s)
    assert.equal(r.label.n, i)
    if (i === 2) {
      assert.equal(r.pair.label.n, 1)
      assert.deepEqual(relay(reload(s)), r)
    }
    if (i === 3) assert.equal(r.pair, undefined)
    assert.equal(!!r.atWindow, atWindow)
    assert.equal(r.fruit, true)
    assert.equal(r.bag, undefined)
    if (i === 20) {
      s = reload(s)
      assert.deepEqual(relay(s), r)
      tick(s, 1.7)
      assert.equal(relay(s), undefined)
    }
  }
  assert.equal(relay(s), undefined)
  assert.equal(s.ledger.groups[1].single, undefined)
  assert.equal(s.book.departures.at(-1).label.n, 100)
  assert.equal(s.ledger.flows.售茶, 70000)
})

test('错杯不交给帮手，单杯之后改交整袋不残留旧杯号', () => {
  const s = office()
  s.hands[0] = {tea: 300, fruit: true, hits: 4, lid: true, ice: false}
  act(s, '标签机', 0)
  assert.match(act(s, '窗口', 0), /退杯/)
  assert.equal(relay(s), undefined)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  s.hands[0] = {tea: 300, fruit: true, hits: 4, lid: true, ice: true}
  act(s, '标签机', 0)
  act(s, '窗口', 0)
  assert.ok(relay(s).label)
  stage(s, '甲位')
  tick(s, 3.1)
  assert.equal(relay(s).bag, 4)
  assert.equal(s.ledger.groups[1].single, undefined)
})

test('两袋同一时刻手递，尾杯由主顾拿走，两个帮手各自带原袋离开', () => {
  const s = twoBags()
  act(s, '窗口', 0)
  act(s, '窗口', 1)
  const before = runnerTrips(s)
  assert.ok(before.every(trip => trip.atWindow))
  assert.deepEqual(before.map(r => r.caps.filter(Boolean).map(c => c.n)), [[1, 2], [3, 4]])
  assert.match(relay(s).text, /4\/5/)
  const t = reload(s)
  assert.deepEqual(runnerTrips(t), before)
  act(t, 12, 0)
  act(t, '窗口', 0)
  assert.equal(t.served, 5)
  assert.equal(t.book.departures.at(-1).label.n, 5)
  assert.equal(relay(t), undefined)
  assert.deepEqual(runnerTrips(t), before)
  tick(t, 1.66)
  assert.deepEqual(runnerTrips(t), [])
  assert.equal(t.book.runners, undefined)
  assert.equal(t.ledger.flows.售茶, 3500)
})

test('临近接袋时手递单杯不遮住核单袋，前趟离开时后趟仍在', () => {
  const s = office()
  stage(s, '甲位')
  tick(s, 2.3)
  s.hands[1] = {tea: 300, fruit: true, hits: 4, lid: true, ice: true}
  act(s, '标签机', 1)
  act(s, '窗口', 1)
  tick(s, 0.8)
  const t = reload(s)
  const [first, second] = runnerTrips(t)
  assert.equal(first.label.n, 5)
  assert.equal(second.bay, '甲位')
  assert.equal(second.bag, 4)
  tick(t, 0.9)
  const trips = runnerTrips(t)
  assert.equal(trips[0], undefined)
  assert.equal(trips[1].bag, 4)
  assert.equal(t.served, 5)
})

test('四条接力路线与排队位留出身体宽度，向左离开时不交叉', () => {
  for (const [i, [x,z]] of runnerPlaces.entries()) {
    for (const [,otherZ] of runnerPlaces.slice(0,i)) assert.ok(Math.abs(z-otherZ) >= 0.56)
    for (const [qx,qz] of queuePlaces)
      assert.ok(Math.hypot(Math.max(qx-x, 0), qz-z) >= 0.56)
  }
})

test('四次不同袋交接不争同一条路线，满员后只替换最早一趟，不重收或漏收', () => {
  const s = office()
  for (let i = 0; i < 5; i++) {
    stage(s, '甲位')
    act(s, '甲位', 0)
    act(s, '窗口', 0)
    const active = runnerTrips(s).filter(Boolean)
    assert.equal(active.length, Math.min(4, i + 1))
    assert.deepEqual(active.flatMap(t => t.caps.map(c => c.n)).sort((a,b) => a-b),
      Array.from({length: active.length * 4}, (_,j) => 4 * (i + 1 - active.length) + j + 1))
    assert.equal(s.served, (i + 1) * 4)
  }
  const t = reload(s)
  tick(t, 2)
  assert.deepEqual(runnerTrips(t), [])
  assert.equal(t.ledger.groups[1].paid, 20)
  assert.equal(t.ledger.flows.售茶, 14000)
})
