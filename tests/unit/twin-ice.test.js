import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { installed, twoSlush } from '../../tools/twin-ice-fixture.mjs'
import { twinStamp, twinGuide } from '../../src/twin-ice.js'
const press = (s) => act(s, '双口出冰', 0)
test('买一次，六份落冰与手动同量，读档重按不加重', () => {
  const s = installed(),
    manual = twoSlush()
  assert.equal(s.money, 44)
  assert.equal(s.ledger.purchases.at(-1).cents, 3600)
  assert.match(twinGuide(s, s.hands[0])[1], /空格/)
  press(s)
  for (let h = 0; h < 2; h++)
    for (let i = 0; i < 3; i++) act(manual, '制冰机', h)
  assert.deepEqual(s.hands, manual.hands)
  assert.deepEqual(s.ice, manual.ice)
  const saved = restore(structuredClone(s))
  press(saved)
  tick(saved, 0.5)
  press(saved)
  assert.equal(saved.ice.reserve, 18)
  assert.equal(saved.ledger.twinIce, 6)
  assert.equal(saved.ledger.twinPress, 1)
})
test('左边不够三份，右杯只差一份，保留冰龄和化水时刻', () => {
  const s = installed()
  act(s, '加冰', 1)
  act(s, '加冰', 1)
  s.ice.reserve = 2
  s.ice.reserveAges = [75]
  press(s)
  assert.deepEqual(
    s.hands.map((c) => Number(c.ice)),
    [0, 3],
  )
  assert.equal(s.hands[1].iceAt[2], s.time - 75)
  assert.equal(s.ice.reserve, 1)
})
test('脏手、去冰、错签、装不下、封口不影响另一出口；太早取冰会等', () => {
  for (const change of [
    (s) => (s.clean.hands[0] = true),
    (s) => (s.hands[0].label.ice = s.book.queue[1].items[2].ice = false),
    (s) => (s.hands[0].label.n = 0),
    (s) => (s.hands[0].tea = 420),
    (s) => (s.hands[0].lid = true),
  ]) {
    const s = installed()
    change(s)
    press(s)
    assert.deepEqual(
      s.hands.map((c) => Number(c.ice)),
      [0, 3],
    )
    assert.equal(s.ice.reserve, 21)
  }
  const s = installed()
  s.book.queue[1].pickupAt = s.time + 55
  assert.match(press(s), /等取件/)
  assert.equal(s.ice.reserve, 24)
  tick(s, 11)
  press(s)
  assert.equal(s.ice.reserve, 18)
})
test('联机拒绝远程和旧指令，交换两杯后重新按才落冰', () => {
  const s = room(installed())
  const send = (stamp) =>
    command(s, 0, { id: '双口出冰', h: 0, twinStamp: stamp })
  const stamp = twinStamp(s)
  s.positions[0].x = 3
  send(stamp)
  assert.equal(s.ice.reserve, 24)
  s.positions[0].x = -2.64
  s.hands.reverse()
  assert.match(send(stamp), /变了/)
  send(twinStamp(s))
  assert.equal(s.ice.reserve, 18)
  assert.match(send(stamp), /变了/)
})
import { prepared } from '../../tools/velvet-fixture.mjs'
import { guide } from '../../src/guide.js'
test('从开早洗瓜泡茶到售出冰沙，跟单看双口，搅打读档不再加冰', () => {
  let s = prepared('slush')
  s.money += 36
  act(s, '装双口', 1)
  assert.match(guide(s)[1], /空格/)
  press(s)
  assert.equal(guide(s)[0], '搅拌机')
  act(s, '搅拌机', 0)
  tick(s, 0.45)
  s = restore(structuredClone(s))
  tick(s, 6)
  act(s, '搅拌机', 0)
  tick(s, 1)
  act(s, '封杯', 0)
  act(s, '出餐', 0)
  assert.equal(s.ledger.flows.售茶, 1200)
  assert.equal(s.ledger.twinIce, 3)
  assert.equal(s.ice.bin, 12)
  assert.equal(s.ice.reserve, 21)
})
test('正常冰与冰沙各差一份，左杯先接，后机下一轮补够才接右杯', () => {
  const s = installed()
  const regular = { drink: 'melon', sugar: 1, ice: true }
  Object.assign(s.hands[0].label, regular)
  s.book.queue[1].items[2] = regular
  act(s, '加冰', 1)
  act(s, '加冰', 1)
  s.ice.reserve = 1
  s.ice.remaining = 1
  press(s)
  assert.deepEqual(
    s.hands.map((c) => Number(c.ice)),
    [1, 2],
  )
  assert.equal(s.ice.reserve, 0)
  tick(s, 1.1)
  press(s)
  assert.deepEqual(
    s.hands.map((c) => Number(c.ice)),
    [1, 3],
  )
  assert.equal(s.ice.reserve, 5)
  assert.equal(s.ledger.twinPress, 2)
  assert.equal(s.ledger.twinIce, 2)
})
