import { line } from '../../tools/sim/simulate-line.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, restore, tick } from '../../src/shop.js'
import { stagedFruit } from '../../tools/portion-fixture.mjs'

function pickup(s, h = 0) {
  act(s, '店员分瓜', h)
  for (let i = 0; i < 100 && !s.prepper.hands[0]; i++) tick(s, 0.1)
  assert.ok(s.prepper.hands[0]?.portionRun)
}

for (const tray of [false, true]) {
  const name = tray ? '接瓜盒' : '瓜盆'
  test(name + '在小禾手里读档，店主不能再拿一份，撤派按原日期退料', () => {
    const s = stagedFruit(tray)
    const dates = [...(tray ? s.prep.catchDates : s.fruitDates)]
    pickup(s)
    const t = restore(JSON.parse(JSON.stringify(s)))
    act(t, name, 0)
    assert.equal(t.hands[0], null)
    act(t, '店员分瓜', 0)
    tick(t, 12)
    assert.deepEqual(tray ? t.prep.catchDates : t.fruitDates, dates)
    assert.equal(t.prepper.hands[0], null)
    assert.ok(!t.ledger.staffFruitCups)
  })
  test(name + '途中撤杯、改签、脏杯、已有茶都跳过，只分有效签杯', () => {
    const s = stagedFruit(tray)
    pickup(s)
    act(s, 3, 0)
    s.slots[4].label.void = true
    s.slots[5].tainted = true
    s.slots[6].tea = 10
    tick(s, 14)
    assert.equal(s.ledger.staffFruitCups, 1)
    assert.ok(s.slots[7].fruit)
    assert.ok(!s.hands[0].fruit)
    assert.equal(tray ? s.prep.catchDates.length : s.melon, 4)
  })
}
test('右排单独派工，原料台移走后先取空盆到后场装瓜，再还盆', () => {
  const s = stagedFruit(false, true)
  s.layout.加瓜 = '后台'
  act(s, '店员分瓜', 0)
  tick(s, 5)
  assert.equal(s.melon, 5)
  pickup(s, 1)
  assert.equal(s.prepper.hands[0].count, 0)
  tick(s, 25)
  assert.equal(s.ledger.staffFruitCups, 5)
  assert.equal(s.prepper.hands[0], null)
  assert.equal(s.melon, 0)
})

test('店主在后门搬箱时小禾让出转身空间，两种工位都能分完百杯', () => {
  for (const fruitRoute of ['counter', 'tray']) {
    const { s } = line({
      fruitRoute,
      specialist: true,
      portion: true,
      physical: true,
      stand: 1.8,
      reach: 0.38,
      openFirst: true,
      rolling: true,
      cleaner: true,
    })
    assert.equal(s.history[0].staffFruitCups, 100)
    assert.equal(s.served, 100)
    assert.equal(s.history[0].errors, 0)
  }
})
