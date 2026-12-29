import { heldCupHints } from '../../src/held-cups.js'
import { schedule, checkAt } from '../../src/pickup.js'
import {
  bagStatus,
  coldRisk,
  reheatPocket,
  returnedPocket,
  bayHint,
  problemCup,
} from '../../src/packing.js'
import { partial, coolingBag } from '../../tools/warm-handoff-fixture.mjs'
import { earlyHandoff, handoffDeadline } from '../../src/rush-bag.js'
import { act, restore, tick } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { cup } from '../../src/prep.js'
import { warmSeconds } from '../../src/drinks.js'
import test from 'node:test'
import assert from 'node:assert/strict'

test('最先凉的杯不一定最先过期，部分热饮先递，核算原签和原期限', () => {
  const s = partial(),
    b = s.bays.甲位
  assert.equal(warmSeconds(b.cups[1], s.time), 14)
  assert.match(bagStatus(s, b), /第2杯余温 14 秒/)
  assert.equal(coldRisk(b, s.time + 51), b.cups[1])
  assert.equal(handoffDeadline(s, b.cups[1]), s.time + 14)
  assert.match(earlyHandoff(s, b).text, /第2杯余温14秒/)
  assert.equal(guide(s)[0], '甲位')
  const until = b.cups[1].until
  act(s, '甲位', 0)
  assert.equal(guide(s)[0], '出餐')
  act(s, '出餐', 0)
  assert.equal(s.served, 2)
  assert.equal(s.ledger.flows.售茶, 2000)
  assert.equal(b.cups[1].until, until)
  assert.equal(s.book.queue.at(-1).left, 10)
})
test('客人未到、杯子已凉、复秤没过都不催提袋', () => {
  for (const change of [
    (s, b) => (s.book.queue.at(-1).pickupAt = s.time + 1),
    (s, b) => (b.cups[1].coolAt -= 14),
    (s, b) => (b.readings = [{ held: true }]),
  ]) {
    const s = partial(),
      b = s.bays.甲位
    change(s, b)
    assert.equal(earlyHandoff(s, b), undefined)
  }
})
test('阿满也按余温估算路程，能赶上才提袋，读档接着交', () => {
  for (const remaining of [0.1, 14]) {
    let s = partial()
    s.bays.甲位.cups[1].coolAt = s.time + 40 + remaining
    s.money = 30
    act(s, '请店员', 0)
    act(s, '临期先递', 0)
    tick(s, 0.05)
    s = restore(structuredClone(s))
    tick(s, 7)
    assert.equal(s.served, remaining === 14 ? 2 : 0)
    assert.equal(s.ledger.rushCups ?? 0, s.served)
  }
})
test('满袋核单能赶上就留台，恰好凉掉要先递', () => {
  const s = partial(4)
  const bag = s.bays.甲位
  const [{ at }] = schedule(s)
  assert.ok(at > s.time)
  bag.cups[1].coolAt = at + 41
  assert.equal(earlyHandoff(s, bag), undefined)
  bag.cups[1].coolAt--
  assert.match(earlyHandoff(s, bag).text, /第2杯余温/)
})
test('双手单杯按余温直交，换手跟着杯走，凉掉后不再推荐', () => {
  const s = partial()
  s.hands = s.bays.甲位.cups.splice(0)
  s.hands[0].coolAt = s.time + 54.4
  s.hands[0].until = s.time + 15
  assert.match(guide(s)[1], /右键直交第 2 杯/)
  assert.match(heldCupHints(s).lines[1], /余温 14 秒.*可单杯/)
  s.hands.reverse()
  assert.match(guide(s)[1], /左键直交第 2 杯/)
  s.hands[0].coolAt = s.time + 40
  assert.doesNotMatch(heldCupHints(s).lines[0], /可单杯/)
})
test('双台与双手两袋按未取整的先后递，先救乙位', () => {
  const s = partial(4)
  const a = s.bays.甲位
  s.bays.乙位 = { ...a, cups: a.cups.splice(2) }
  s.bays.乙位.cups[0].coolAt = s.time + 53.8
  assert.equal(guide(s)[0], '乙位')
  act(s, '甲位', 0)
  act(s, '乙位', 1)
  assert.match(guide(s)[1], /右键先递这袋/)
  s.hands.reverse()
  assert.match(guide(s)[1], /左键先递这袋/)
  act(s, '出餐', 0)
  assert.equal(s.served, 2)
})
test('冷热混袋选最早失去口感的杯，泡沫、冰沙和余温都参与排序', () => {
  const s = partial(4),
    b = s.bays.甲位,
    o = s.book.queue.at(-1)
  for (const [i, drink, contents] of [
    [
      2,
      'slush',
      {
        tea: 150,
        ice: 3,
        fruit: true,
        hits: 4,
        blended: true,
        slushUntil: s.time + 10,
      },
    ],
    [3, 'foam', { tea: 330, ice: 1, shakes: 4, foamUntil: s.time + 8 }],
  ]) {
    const line = { drink, sugar: 1, ice: true }
    o.items[i] = line
    b.cups[i] = {
      ...cup(),
      label: { ...line, id: o.id, n: i + 1, qty: 12 },
      lid: true,
      sugar: 1,
      until: s.time + 100,
      ...contents,
    }
  }
  const foam = b.cups.pop()
  s.hands[0] = foam
  assert.match(earlyHandoff(s, b).text, /第3杯冰沙余10秒/)
  assert.match(heldCupHints(s).lines[0], /可单杯/)
  act(s, '甲位', 1)
  assert.match(guide(s)[1], /左键先递临期杯/)
  act(s, '出餐', 0)
  act(s, '出餐', 1)
  assert.equal(s.served, 4)
})

test('散杯交接也先救快凉的那杯，即使另一杯的原料先过期', () => {
  const s = partial()
  const [first, second] = s.bays.甲位.cups.splice(0)
  s.slots[8] = first
  s.slots[9] = second
  s.money = 30
  act(s, '请店员', 0)
  for (let i = 0; i < 100 && s.slots[8] && s.slots[9]; i++) tick(s, 0.05)
  assert.equal(s.slots[9], null)
  assert.equal(s.slots[8], first)
  assert.ok(s.staff.hands.includes(second))
})

test('团单未到先恒温，上一袋核对时间也留出来，临近才从右垫接走', () => {
  const s = partial()
  const c = s.bays.甲位.cups.shift()
  s.bays.甲位.cups.length = 0
  c.lid = false
  c.coolAt = s.time + 50
  s.slots[2] = c
  s.wings = true
  const o = s.book.queue.at(-1)
  o.pickupAt = s.time + 36
  o.checkedAt = s.time + 42
  s.money = 30
  for (const id of ['请店员', '阀旁接杯', '店员装袋']) act(s, id, 0)
  tick(s, 14)
  assert.equal(s.slots[2], c)
  assert.match(s.staff.task, /预订先保温/)
  tick(s, 10)
  assert.equal(s.slots[2], null)
  assert.ok(s.bays.甲位.cups.includes(c))
})

function twoHotCups(seconds, pad) {
  const s = partial()
  const [urgent, other] = s.bays.甲位.cups.splice(0)
  urgent.lid = other.lid = false
  urgent.coolAt = s.time + 20 + seconds
  other.coolAt = s.time + 45
  s.slots[12] = urgent
  s.slots[pad] = other
  s.money = 30
  act(s, '请店员', 0)
  for (let n = 0; n < 3; n++) act(s, '接杯区域', 0)
  return s
}

test('双手接热饮按杯距决定顺拿还是直交，临界取杯读档保留伸手进度', () => {
  for (const [seconds, pad, paired] of [
    [3, 8, false],
    [4, 8, false],
    [5, 8, true],
    [4, 11, true],
    [3.5, 11, true],
  ]) {
    let s = twoHotCups(seconds, pad)
    let together = false
    for (let i = 0; i < 80; i++) {
      tick(s, 0.1)
      if (s.staff.task === '再接一杯' && s.staff.progress === 1)
        s = restore(structuredClone(s))
      if (s.staff.hands.every(Boolean)) together = true
    }
    assert.equal(together, paired, seconds + '秒，杯位' + pad)
    assert.equal(s.staff.served, 2)
    assert.equal(s.ledger.flows.售茶, 2000)
  }
})

test('去拿第二杯时被挡或搭档接走，先交手里的热饮，不隔人伸手', () => {
  for (const taken of [false, true]) {
    const s = twoHotCups(5, 8)
    tick(s, 2)
    assert.equal(s.staff.task, '再接一杯')
    if (taken) act(s, 8, 0)
    tick(s, 5, taken ? undefined : { x: 0.76, z: 1.12 })
    assert.equal(s.staff.served, 1)
    assert.equal((taken ? s.hands[0] : s.slots[8]).label.n, 2)
    if (!taken) {
      tick(s, 5)
      assert.equal(s.staff.served, 2)
    }
  }
})

test('冷热两杯同时在手，热杯先递再摇冷奶茶', () => {
  const s = twoHotCups(5, 8)
  const c = s.slots[8]
  const order = s.book.queue.at(-1)
  order.items[1].drink = c.label.drink = 'latte'
  c.tea = 220
  delete c.coolAt
  delete c.heatMix
  let paired = false,
    shaken = false
  for (let i = 0; i < 120; i++) {
    tick(s, 0.1)
    if (s.staff.hands.every(Boolean)) paired = true
    if (s.staff.task === '摇茶') {
      assert.equal(s.staff.served, 1)
      shaken = true
    }
  }
  assert.ok(paired && shaken)
  assert.equal(s.staff.served, 2)
  assert.equal(s.ledger.flows.售茶, 1900)
})

test('同客两袋排队，原位照原顺序算，抽杯和整袋提起都要算前袋核单', () => {
  for (const lift of [true, false]) {
    const s = coolingBag()
    const o = s.book.queue[0]
    const bag = s.bays.甲位
    const c = bag.cups[1]
    c.coolAt = s.time + 40 + 20
    assert.equal(reheatPocket(s, '甲位'), undefined)
    act(s, '打包袋', 0)
    act(s, '乙位', 0)
    for (let n = 5; n <= 8; n++) {
      s.hands[0] = {
        ...cup(),
        label: { ...o.items[n - 1], id: o.id, n, qty: 12 },
        lid: true,
        tea: 380,
        until: s.time + 120,
      }
      act(s, '乙位', 0)
    }
    assert.equal(checkAt(s, o, bag), o.pickupAt + 3)
    assert.equal(checkAt(s, o), o.pickupAt + 9)
    act(s, '甲位', 0)
    assert.equal(problemCup(s, bag), 1)
    assert.equal(checkAt(s, o, bag), o.pickupAt + 6)
    act(s, '甲位', 0)
    assert.deepEqual(reheatPocket(s, '甲位'), {
      slot: 3,
      number: 2,
      action: '抽甲位3',
    })
    assert.match(bayHint(s, '甲位'), /抽第 2 杯/)
    assert.match(guide(s)[1], /抽 2 号杯/)
    if (lift) {
      act(s, '甲位', 0)
      act(s, '袋内取放', 0)
      assert.equal(s.hands[1], c)
      continue
    }
    bag.readings = bag.cups.map((c) => ({ n: c.label.n }))
    act(s, '抽甲位3', 0)
    assert.deepEqual(
      bag.readings.map((r) => r.n),
      [1, 3, 4],
    )
    assert.equal(s.hands[0], c)
    assert.equal(guide(s)[0], '封杯')
    act(s, '揭盖', 0)
    assert.equal(guide(s)[0], 1)
    act(s, 1, 0)
    tick(s, 6)
    act(s, 1, 0)
    act(s, '封杯', 0)
    act(s, '甲位', 0)
    assert.equal(reheatPocket(s, '甲位'), undefined)
    tick(s, 16)
    assert.equal(s.served, 8)
    assert.deepEqual(
      o.handoffs.map((h) => h.numbers),
      [
        [5, 6, 7, 8],
        [1, 3, 4, 2],
      ],
    )
  }
})

test('袋里抽出的杯尚温但撑不到核单，手签和阿满都提醒复温', () => {
  const s = coolingBag()
  act(s, '抽甲位3', 0)
  assert.match(heldCupHints(s).lines[0], /核单前会凉/)
  act(s, 8, 0)
  s.money = 30
  act(s, '请店员', 0)
  act(s, '店员装袋', 0)
  tick(s, 1)
  assert.match(s.staff.task, /第2杯.*回温/)
  assert.equal(s.slots[8].label.n, 2)
})

test('热饮核单退回，重开存档后按杯签找回错位的凉杯', () => {
  const s = coolingBag()
  tick(s, 19)
  const resumed = restore(JSON.parse(JSON.stringify(s)))
  const retry = returnedPocket(resumed, '甲位')
  assert.equal(retry?.kind, 'heat')
  assert.equal(retry.slot, 3)
  assert.match(guide(resumed)[1], /抽 2 号杯.*回温/)
  act(resumed, retry.action, 1)
  assert.equal(resumed.hands[1].label.n, 2)
  assert.equal(returnedPocket(resumed, '甲位'), undefined)
})
