import { moveStation } from '../../src/layout.js'
import { bookedShop } from '../../tools/sim/simulate-slush.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { festivalMorning } from '../../tools/sim/simulate-festival.mjs'
import { reload } from '../../tools/sim/simulate-sports.mjs'
import { act, tick } from '../../src/shop.js'
function morning() {
  const s = festivalMorning()
  for (const id of ['请店员', '店员补冰', '接单开关', '接单开关']) act(s, id, 1)
  s.ice.bin = 2
  return s
}
test('空手看校庆余签，印够十二杯冰饮才出发，桶在路上跨读档', () => {
  let s = morning()
  tick(s, 5)
  assert.equal(s.staff.task, '候单')
  tick(s, 1)
  assert.equal(s.staff.task, '提冰桶')
  for (let i = 0; i < 70 && !s.staff.hands[0]; i++) tick(s, 0.1)
  const bucket = s.staff.hands[0]
  assert.equal(bucket.tool, '冰桶')
  assert.equal(bucket.count, 10)
  assert.equal(bucket.iceAt.length, 10)
  assert.ok(bucket.iceAt.every((at) => at <= s.time && s.time - at < 0.11))
  assert.equal(s.ice.reserve, 14)
  assert.equal(s.ice.bin, 2)
  s = reload(s)
  assert.match(act(s, '制冰机', 1), /取走/)
  tick(s, 6)
  assert.equal(s.ice.bin, 12)
  assert.equal(s.ice.binAges.length, 10)
  assert.ok(s.ice.binAges.every((age) => age > 0))
  assert.equal(s.staff.iceMoved, 10)
  assert.equal(s.staff.refills, 1)
  assert.equal(s.staff.hands[0], null)
})
test('签不够、卷中有废签、前台在制冰或玩家先提走时不重复派工', () => {
  for (const change of [
    (s) => s.printer.roll.splice(25),
    (s) => {
      s.printer.roll.splice(26)
      s.printer.roll[25].void = true
    },
    (s) => (s.ice.bin = 3),
    (s) => (s.ice.reserve = 3),
    (s) => (s.maker = { on: true, progress: 0 }),
    (s) => act(s, '店员补冰', 0),
    (s) => act(s, '制冰机', 1),
    (s) => (s.book.queue = []),
  ]) {
    const s = morning()
    change(s)
    tick(s, 15)
    assert.equal(s.staff.refills, undefined, String(change))
    assert.equal(s.staff.hands[0], null)
  }
})
test('员工走到一半玩家抢先取桶，员工收手', () => {
  const s = morning()
  tick(s, 6)
  assert.equal(s.staff.task, '提冰桶')
  act(s, '制冰机', 1)
  tick(s, 10)
  assert.equal(s.staff.task, '候单')
  assert.equal(s.ice.reserve, 14)
  assert.equal(s.hands[1].count, 10)
})
function finalRow() {
  const s = morning()
  s.ice.bin = 1
  s.printer.roll = s.printer.roll.slice(-5)
  s.staff.active = false
  tick(s, 18)
  act(s, '五连杯', 0)
  act(s, '标签机', 1)
  for (let i = 8; i <= 12; i++) {
    act(s, i, 0)
    act(s, i, 1)
  }
  assert.deepEqual(
    s.slots.slice(8, 13).map((c) => c.label.n),
    [96, 97, 98, 99, 100],
  )
  assert.equal(s.printer.roll.length, 0)
  s.staff.active = true
  return s
}
test('只剩五张杯签，盒里一份，只提四份，途中读档不多提', () => {
  let s = finalRow()
  for (let i = 0; i < 100 && !s.staff.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.staff.target, '四份冰')
  assert.equal(s.staff.hands[0]?.count, 4)
  assert.equal(s.ice.reserve, 20)
  s = reload(s)
  tick(s, 12)
  assert.equal(s.ice.bin, 5)
  assert.equal(s.staff.refills, 1)
  assert.equal(s.staff.iceMoved, 4)
})
test('最后十一张签和十二张含一张废签均只提小份', () => {
  for (const n of [31, 32]) {
    const s = morning()
    s.printer.roll.splice(n)
    if (n === 32) s.printer.roll[25].void = true
    tick(s, 16)
    assert.equal(s.staff.iceMoved, 4)
    assert.equal(s.ice.bin, 6)
  }
})
test('余签与台面去重，撤销、过期、已加冰、封盖或冰斗有余量不凑四份', () => {
  for (const change of [
    (s) => (s.slots[8].label.void = true),
    (s) => (s.slots[8].stale = true),
    (s) => (s.slots[8].lid = true),
    (s) => (s.slots[8].ice = true),
    (s) => (s.slots[8].label = s.slots[9].label),
    (s) => (s.hands[1] = { tool: '冰斗', count: 1 }),
    (s) => (s.ice.reserve = 3),
    (s) => (s.ice.bin = 2),
  ]) {
    const s = finalRow()
    change(s)
    tick(s, 12)
    assert.equal(s.staff.refills, undefined, String(change))
  }
})
test('去后场途中玩家拿走一杯，见不到四份缺口就空手返回', () => {
  const s = finalRow()
  tick(s, 0.3)
  assert.equal(s.staff.target, '四份冰')
  act(s, 8, 1)
  tick(s, 6)
  assert.equal(s.staff.task, '候单')
  assert.equal(s.ice.reserve, 24)
  assert.equal(s.staff.refills, undefined)
  act(s, 8, 1)
  tick(s, 12)
  assert.equal(s.staff.iceMoved, 4)
})

test('末排预测补冰不把斗里的融水和空格算进可用份数', () => {
  const s = finalRow()
  s.hands[1] = { tool: '冰斗', count: 1, iceAt: [null, s.time - 120] }
  tick(s, 12)
  assert.equal(s.staff.iceMoved, 4)
  assert.equal(s.ice.bin, 5)
})

test('四杯冰沙用十二份冰，印到第四张就提大桶，搭档已有四格则提小桶', () => {
  for (const held of [0, 4]) {
    const s = bookedShop()
    s.ice.bin = 2
    if (held)
      s.partner = {
        hands: [
          null,
          { tool: '冰斗', count: held, iceAt: Array(held).fill(s.time) },
        ],
        dirty: [false, false],
      }
    act(s, '请店员', 1)
    act(s, '店员补冰', 1)
    tick(s, 0.5)
    assert.equal(s.staff.task, '候单')
    tick(s, 0.3)
    assert.equal(s.staff.target, held ? '四份冰' : '制冰机')
    tick(s, 10)
    assert.equal(s.staff.iceMoved, held ? 4 : 10)
    assert.equal(s.ice.bin, held ? 6 : 12)
  }
})

test('两杯冰沙已有一格，重复纸签不重算，第二格入杯后撤销补冰', () => {
  const s = bookedShop()
  tick(s, 1)
  const [first, second] = s.printer.roll
  s.printer.roll = [first]
  s.slots[8] = { tea: 0, label: first, ice: true }
  s.slots[9] = { tea: 0, label: second }
  s.ice.bin = 1
  act(s, '请店员', 1)
  act(s, '店员补冰', 1)
  tick(s, 0.25)
  assert.equal(s.staff.target, '四份冰')
  s.slots[8].ice = 2
  tick(s, 8)
  assert.equal(s.staff.iceMoved, undefined)
  assert.equal(s.staff.task, '候单')
})

test('大单缺冰时按后机实存提桶，路上出冰也只按取桶瞬间扣账', () => {
  for (const remaining of [8, 30]) {
    const s = morning()
    s.ice.reserve = 9
    s.ice.remaining = remaining
    tick(s, 17)
    assert.equal(s.staff.iceMoved, remaining === 8 ? 10 : 9)
    assert.equal(s.ice.bin, 2 + s.staff.iceMoved)
    assert.equal(s.ice.reserve, remaining === 8 ? 5 : 0)
  }
})

test('亮灯但冰盒偏离八厘米，员工改提桶，途中对准后给桶留位', () => {
  let s = morning()
  s.maker = { on: true, progress: 3, left: 1 }
  moveStation(s, '加冰')
  moveStation(s, '右一', 1)
  moveStation(s, '右一', 1)
  moveStation(s, '右一')
  tick(s, 6)
  assert.equal(s.staff.task, '提冰桶')
  for (let i = 0; i < 70 && !s.staff.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[0]?.count, 10)
  s = reload(s)
  moveStation(s, '加冰')
  moveStation(s, '右一', -1)
  moveStation(s, '右一')
  tick(s, 9)
  assert.equal(s.ice.bin, 12)
  assert.equal(s.staff.iceMoved, 10)
  assert.equal(s.maker.left, 1)
  assert.equal(s.maker.progress, 3)
})
test('瓜台冰已在手，临时出现五杯缺口，改送饮料后再提一桶给瓜台', () => {
  const s = finalRow()
  s.staff.forecastIce = false
  s.melon = 5
  s.fruitDates = Array(5).fill(s.time + 230)
  act(s, '店员保冷', 0)
  for (let i = 0; i < 100 && !s.staff.hands[0]; i++) tick(s, 0.1)
  assert.ok(s.staff.hands[0]?.forFruit)
  act(s, '店员补冰', 1)
  tick(s, 0.2)
  assert.equal(s.staff.target, '加冰')
  assert.equal(s.staff.task, '补冰')
  const t = reload(s)
  for (let i = 0; i < 150 && !t.staff.iceMoved; i++) tick(t, 0.1)
  assert.equal(t.staff.iceMoved, 4)
  assert.equal(t.ledger.fruitIce, undefined)
  assert.equal(t.ice.bin, 5)
  assert.ok(t.staff.coolOnce)
  tick(t, 12)
  assert.equal(t.ledger.staffFruitIce, 4)
  assert.equal(t.ice.bin, 5)
  assert.equal(t.staff.hands[0], null)
})

test('阿满走向后机时上调前台定量，取冰前重看缺口，不重复备冰', () => {
  const s = bookedShop(240)
  s.ice.bin = 2
  act(s, '请店员', 0)
  act(s, '店员补冰', 1)
  act(s, '台上制冰', 0)
  for (let i = 0; i < 6; i++) act(s, '制冰加一', 0)
  tick(s, 1)
  assert.equal(s.staff.target, '四份冰')
  for (let i = 0; i < 4; i++) act(s, '制冰加一', 0)
  tick(s, 40)
  assert.equal(s.staff.refills, undefined)
  assert.equal(s.ice.reserve, 24)
  assert.equal(s.ice.bin, 12)
  assert.equal(s.ledger.madeIce, 10)
})
