import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore, operate } from '../../src/shop.js'
import { labelPairStamp, pairLabelHint } from '../../src/labels.js'
import { room, command } from '../../src/coop.js'

function cups(t = 17) {
  const s = fresh()
  s.book.visits = 3
  act(s, '接单开关', 0)
  tick(s, t)
  act(s, '双抽杯', 0)
  return s
}
const roll = '双贴卷'
test('纸卷只出一张、手脏、右杯受污或已有签时不动两杯', () => {
  const s = cups(0.23)
  for (const change of [
    () => {},
    () => {
      tick(s, 2)
      s.clean.hands[1] = true
    },
    () => {
      s.clean.hands[1] = false
      s.hands[1].tainted = true
    },
    () => {
      delete s.hands[1].tainted
      act(s, '标签机', 1)
    },
  ]) {
    change()
    const before = JSON.stringify([s.hands, s.printer.roll])
    act(s, roll, 0)
    assert.equal(JSON.stringify([s.hands, s.printer.roll]), before)
  }
  assert.equal(s.hands[1].label.n, 1)
})
test('夹上双贴同组，读档后动作过期但签保留', () => {
  let s = cups()
  act(s, '双贴选签1/1', 0)
  assert.deepEqual(
    s.hands.map((c) => c.label.n),
    [1, 2],
  )
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 1)
  assert.equal(s.printer.pair, undefined)
  assert.deepEqual(
    s.printer.roll.map((l) => l.n),
    [3, 4, 5],
  )
})
test('拼单不跨单凑签，选签不混口味，卷上双贴接奶补糖后阿满卖出两杯', () => {
  let s = fresh()
  s.book.locals = 8
  act(s, '读签头', 0)
  s.money = 100
  act(s, '鲜奶', 0)
  act(s, '接单开关', 0)
  tick(s, 30)
  act(s, '双抽杯', 0)
  assert.match(act(s, roll, 0), /一张/)
  for (let i = 3; i <= 5; i++) {
    if (!s.hands[0]) act(s, '取杯', 0)
    act(s, '标签机', 0)
    act(s, i, 0)
  }
  act(s, '取杯', 0)
  assert.match(act(s, '双贴选签2/3', 0), /一张/)
  assert.match(pairLabelHint(s), /左 3 .*半糖\S*\n右 4 .*全糖/)
  assert.match(act(s, roll, 0), /双贴/)
  assert.deepEqual(
    s.hands.map((c) => c.label.n),
    [3, 4],
  )
  s.hands[1].pearls = 1
  for (const c of s.hands) {
    c.tea = 220
    c.until = 160
  }
  operate(s, '双杯量奶', 0)
  tick(s, 0.15)
  operate(s, '双杯读糖', 0)
  tick(s, 2)
  assert.deepEqual(
    s.hands.map((c) => [c.milk, c.sugar]),
    [
      [130, 1],
      [130, 2],
    ],
  )
  act(s, 8, 0)
  act(s, 9, 1)
  act(s, '请店员', 0)
  while (s.staff.served < 2 && s.time < 75) tick(s, 0.1)
  assert.equal(s.ledger.flows.售茶, 1900)
  assert.equal(s.ledger.errors, 0)
})
test('搭档抢先贴签后，旧请求不会吞后两张', () => {
  const s = room(cups())
  s.partner.hands = structuredClone(s.hands)
  const send = (twinStamp = labelPairStamp(s, roll)) =>
    command(s, 1, { id: roll, h: 0, twinStamp })
  assert.match(send(), /太远|够不着/)
  s.positions[0].x = s.positions[1].x = -2.7
  const stamp = labelPairStamp(s, roll)
  command(s, 0, { id: '标签机', h: 0 })
  assert.match(send(stamp), /重新对杯/)
  assert.match(send(), /双贴/)
  assert.deepEqual(
    s.partner.hands.map((c) => c.label.n),
    [2, 3],
  )
})
