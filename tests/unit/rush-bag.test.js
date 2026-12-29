import { heldCupHints } from '../../src/held-cups.js'
import { urgentCup } from '../../src/rush-bag.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { act, restore, tick } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { earlyHandoff, tailAdvice } from '../../src/rush-bag.js'
import { bayHint } from '../../src/packing.js'

function scenario(alternate = false) {
  let before
  const result = runFestival(festivalMorning(), true, 0, alternate, 'manual', {
    hand: true,
    drain: true,
    observe(s, key) {
      assert.equal(guide(s)[0], key)
      assert.match(bayHint(s, key), /第89杯余/)
      before = restore(JSON.parse(JSON.stringify(s)))
    },
  })
  return { before, ...result }
}
test('校庆逐站走到正中，甲位和双位都能手递三杯再排尾茶，不延长保质期', () => {
  for (const alternate of [false, true]) {
    const { before, s } = scenario(alternate)
    assert.equal(before.served, 88)
    const deadline = before.bays.甲位.cups[0].until
    assert.equal(deadline, before.teaDate)
    assert.ok(deadline - before.time < 75 && deadline - before.time > 50)
    assert.equal(s.served, 100)
    assert.equal(s.ledger.groups[7].bags, 25)
    assert.equal(s.ledger.flows.售茶, 76000)
    assert.ok(Math.abs(s.ledger.drained - 0.8) < 1e-6)
    assert.equal(s.ledger.errors, 0)
    assert.equal(s.phase, 'closed')
    act(before, '甲位', 0)
    assert.equal(guide(before)[0], '出餐')
    act(before, '出餐', 0)
    assert.deepEqual(before.book.queue[0].handoffs.at(-1).numbers, [89, 90, 91])
    assert.equal(guide(before)[0], '排茶')
    assert.equal(before.teaDate, deadline)
  }
})
test('不抢交未到场、骑手、核重异常、配料错误和过期袋，已经有珠时不报双缺', () => {
  const { before } = scenario()
  for (const change of [
    (s, o) => (o.pickupAt = s.time + 1),
    (s, o) => (o.riderAt = s.time),
    (s) => (s.bays.甲位.readings = [{ held: true }]),
    (s) => (s.bays.甲位.cups[2].pearls = 1),
    (s) => (s.bays.甲位.cups[1].until = s.time),
    (s) => (s.kitchen.pot.left = 2),
    (s) => (s.tea = 1000),
    (s) => (s.bays.甲位.problem = '退袋'),
    (s) => (s.bays.甲位.cups[0].label.void = true),
  ]) {
    const s = structuredClone(before)
    change(s, s.book.queue[0])
    assert.equal(earlyHandoff(s, s.bays.甲位), undefined, String(change))
  }
  before.tea = 1000
  before.bays.甲位.cups[2].until = before.time + 14
  assert.match(earlyHandoff(before, before.bays.甲位).text, /第91杯余14秒/)
})
test('只有少量临期尾茶才提醒，出茶过程中不劝排茶', () => {
  const { before: s } = scenario()
  assert.match(tailAdvice(s), /续接/)
  for (const update of [
    { tea: 0 },
    { tea: 200 },
    { teaDate: s.time },
    { teaDate: s.time + 90 },
    { open: true },
    { jug: { running: true } },
    { reserve: { flow: true } },
  ])
    assert.equal(tailAdvice({ ...s, ...update }), undefined)
})

test('校庆错过临期提醒，双手分两趟抽三杯，原袋留第92杯，补做结清', () => {
  let saved
  const { s, pots } = runFestival(festivalMorning(), true, 0, false, 'manual', {
    drain: true,
    rework: true,
    observe(world) {
      assert.equal(world.served, 88)
      saved = restore(JSON.parse(JSON.stringify(world)))
    },
  })
  assert.match(guide(saved)[1], /按 Q.*89/)
  act(saved, '抽甲位0', 0)
  assert.match(guide(saved)[1], /按 E.*90/)
  act(saved, '抽甲位1', 1)
  for (const h of [0, 1]) {
    assert.equal(guide(saved)[0], '倒掉')
    act(saved, '倒掉', h)
  }
  for (const h of [0, 1]) {
    assert.equal(guide(saved)[0], '清洗站')
    act(saved, '清洗站', h)
  }
  assert.match(guide(saved)[1], /按 Q.*91/)
  act(saved, '抽甲位2', 0)
  assert.deepEqual(saved.bays.甲位.pockets, [3])
  assert.equal(saved.bays.甲位.cups[0].label.n, 92)
  assert.equal(s.served, 100)
  assert.equal(pots, 11)
  assert.equal(s.ledger.cupWaste.groups.到期.pearls, 6)
  assert.equal(s.ledger.cupWaste.filled, 3)
  assert.equal(s.ledger.groups[7].bags, 25)
  assert.deepEqual(s.ledger.groups[7].last.numbers, [100, 89, 90, 91])
  assert.equal(s.ledger.flows.售茶, 76000)
  assert.equal(s.phase, 'closed')
})

function beforeLastCup() {
  const start = festivalMorning()
  act(start, '撑袋架', 0)
  let saved
  runFestival(start, true, 0, false, 'front', {
    thirdSleeve: true,
    beforePack(s, n) {
      if (n === 92) saved = structuredClone(s)
    },
  })
  return saved
}
test('第92杯与前三杯同刻到期，提袋与单杯两手交付，换手后顺序跟杯', () => {
  const s = beforeLastCup()
  assert.equal(s.hands[0].until, s.bays.甲位.cups[0].until)
  assert.match(guide(s)[1], /右键提临期袋/)
  act(s, '甲位', 1)
  assert.match(guide(s)[1], /右键先递临期袋/)
  s.hands.reverse()
  assert.match(guide(s)[1], /左键先递临期袋/)
  act(s, '出餐', 0)
  assert.match(guide(s)[1], /右键直交第 92 杯/)
  act(s, '出餐', 1)
  assert.equal(s.served, 92)
})
test('满袋能按时核完就留台上，核完恰好到期则提袋，逾期不能绕过检查', () => {
  const start = beforeLastCup()
  for (const left of [3.01, 3, 2.5]) {
    const s = structuredClone(start)
    s.time = s.hands[0].until - left
    act(s, '甲位', 0)
    assert.equal(!!earlyHandoff(s, s.bays.甲位), left <= 3)
    if (left > 3) continue
    assert.match(bayHint(s, '甲位'), /别等核单/)
    const waiting = structuredClone(s)
    tick(waiting, 3.01)
    assert.equal(waiting.served, 88)
    assert.match(waiting.bays.甲位.problem, /回收/)
    assert.equal(guide(s)[0], '甲位')
    act(s, '甲位', 0)
    assert.equal(guide(s)[0], '出餐')
    const expired = structuredClone(s)
    expired.time = expired.hands[0].cups[0].until
    act(expired, '出餐', 0)
    assert.equal(expired.served, 88)
    act(s, '出餐', 0)
    assert.equal(s.served, 92)
  }
})
test('临期杯只给能递的团单提示，污杯、错杯、未到客和骑手均不催直交', () => {
  const saved = beforeLastCup()
  assert.match(heldCupHints(saved).lines[0], /余期 7 秒.*单杯/)
  for (const change of [
    (s, c) => (c.tainted = true),
    (s, c) => (c.pearls = 1),
    (s, c) => (c.shakes = 3),
    (s, c) => (c.lid = false),
    (s, c) => (c.label.void = true),
    (s, c) => (c.until = s.time),
    (s, c) => (c.until = s.time + 15.01),
    (s, c, o) => (o.pickupAt = s.time + 1),
    (s, c, o) => (o.riderAt = s.time),
    (s, c, o) => (o.items[91].done = true),
    (s) => (s.open = true),
  ]) {
    const s = structuredClone(saved)
    change(s, s.hands[0], s.book.queue[0])
    assert.equal(urgentCup(s, s.hands[0]), false, String(change))
    assert.doesNotMatch(heldCupHints(s).lines[0], /可单杯/)
  }
  saved.time = saved.hands[0].until - 0.4
  assert.match(heldCupHints(saved).lines[0], /不到 1 秒/)
  saved.time = saved.hands[0].until
  assert.match(heldCupHints(saved).lines[0], /回收/)
})

test('双缺时先把另一只手的同单成品装进去，最后十五秒照常催送', () => {
  const { before: s } = scenario()
  const bag = s.bays.甲位
  s.hands[1] = bag.cups.pop()
  assert.equal(earlyHandoff(s, bag), undefined)
  s.hands[1].lid = false
  assert.ok(earlyHandoff(s, bag))
  s.hands[1].lid = true
  bag.cups[0].until = s.time + 14
  assert.ok(earlyHandoff(s, bag))
})
test('顾客快走时先提半袋，杯子仍新鲜，骑手仍需整袋', () => {
  const { before: s } = scenario()
  const o = s.book.queue[0]
  const bag = s.bays.甲位
  o.due = s.time + 9
  assert.match(earlyHandoff(s, bag).text, /订单还剩9秒/)
  assert.equal(urgentCup(s, bag.cups[0]), true)
  const copy = structuredClone(s)
  copy.hands[0] = copy.bays.甲位.cups.pop()
  assert.match(heldCupHints(copy).lines[0], /顾客还等 9 秒/)
  assert.doesNotMatch(heldCupHints(copy).lines[0], /余温/)
  o.riderAt = s.time
  assert.equal(earlyHandoff(s, bag), undefined)
  assert.equal(urgentCup(s, bag.cups[0]), false)
})

test('先贴签放到茶阀下再递前三杯，余茶仍需排，不能沿用旧期限', () => {
  const { before: s } = scenario()
  for (const id of ['取杯', '标签机', 1, '甲位', '出餐']) act(s, id, 0)
  assert.equal(s.served, 91)
  assert.equal(s.slots[1].label.n, 92)
  assert.equal(guide(s)[0], '排茶')
  act(s, '排茶', 0)
  assert.equal(s.tea, 0)
  assert.equal(s.slots[1].until, undefined)
  assert.notEqual(guide(s)[0], '排茶')
})

test('双缺看茶阀下已贴的签，已有足量茶或珍珠不抢送半袋', () => {
  const { before: s } = scenario()
  for (const id of ['取杯', '标签机', 1]) act(s, id, 0)
  const mid = s.slots[1]
  const bag = s.bays.甲位
  mid.tea = 180
  assert.equal(earlyHandoff(s, bag), undefined)
  mid.tea = 0
  mid.pearls = 2
  assert.equal(earlyHandoff(s, bag), undefined)
  mid.pearls = 0
  s.printer.roll = []
  assert.match(earlyHandoff(s, bag).text, /阀下第92杯缺茶和珠/)
})
