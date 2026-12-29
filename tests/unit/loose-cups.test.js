import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { availableCups } from '../../src/cup-stock.js'
function draw(s, n) {
  for (let i = 0; i < n; i++) {
    act(s, '取杯', 0)
    assert.ok(s.hands[0])
    act(s, i, 0)
  }
}
test('余一只，双抽和五连都不扣款，散杯补给在存档后按批到达', () => {
  let s = fresh()
  draw(s, 9)
  for (const id of ['双抽杯', '五连杯']) {
    assert.match(act(s, id, 0), /只剩 1/)
    assert.ok(!s.hands.some(Boolean))
    assert.equal(s.ledger.flows.杯材, -270)
  }
  act(s, '取杯', 0)
  assert.match(act(s, '取杯', 1), /只剩 0/)
  tick(s, 12)
  s = restore(structuredClone(s))
  tick(s, 5.99)
  assert.equal(availableCups(s), 0)
  tick(s, 0.02)
  assert.equal(availableCups(s), 5)
  tick(s, 18)
  assert.equal(availableCups(s), 10)
  assert.equal(s.ledger.flows.杯材, -300)
})
test('两人各握一摞，退杯位不拿来补散杯，旧档保留余摞', () => {
  let s = room()
  s.positions[0].x = -2.16
  s.positions[1].x = -1.52
  for (const seat of [0, 1]) command(s, seat, { id: '五连杯', h: 0 })
  assert.equal(availableCups(s), 0)
  delete s.looseCups
  s = room(structuredClone(s))
  tick(s, 40)
  assert.equal(availableCups(s), 0)
  for (const seat of [0, 1]) command(s, seat, { id: '五连杯', h: 0 })
  assert.equal(availableCups(s), 10)
  assert.equal(s.ledger.flows.杯材, 0)
})
test('两摞用光后整包应急，长时间只补到散杯上限', () => {
  const s = fresh()
  for (let n = 0; n < 2; n++) {
    act(s, '五连杯', 0)
    for (let i = 0; i < 5; i++) act(s, i + 5 * n, 0)
  }
  assert.equal(availableCups(s), 0)
  act(s, '整包杯', 0)
  act(s, '取杯', 0)
  assert.equal(availableCups(s), 10)
  act(s, '双抽杯', 0)
  assert.equal(s.cupStock, 8)
  assert.equal(s.ledger.flows.杯材, -540)
  tick(s, 999)
  assert.equal(availableCups(s), 18)
})
