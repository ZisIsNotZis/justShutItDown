import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rush } from '../../tools/sim/simulate-party.mjs'
import { room, command } from '../../src/coop.js'
import { act } from '../../src/shop.js'
import { trayBend } from '../../src/paper-step.js'
import { tread, markedCount } from '../../src/paper-marks.js'
import { expire } from '../../src/labels.js'
test('半张进纸时整叠不塌缩，240 张不穿出台面', () => {
  for (const feed of [0, 0.25, 0.5, 0.75, 1]) {
    const total = 239 + feed
    for (let n = 0; n < 235; n++) {
      const a = trayBend(total - n, total),
        b = trayBend(total - n - 1, total)
      assert.ok(Math.abs(a.z - b.z) > 0.143 && a.y >= 1.022 && b.y < 1.453)
    }
  }
})
test('双人同时装盒只扣一次，重发补印不重复排纸', () => {
  const s = room(rush()),
    money = s.money
  s.positions[0].x = -2.9
  s.positions[1].x = -2.1
  const [a, b] = s.printer.roll,
    at = b.at
  tread(s, a)
  for (const seat of [1, 0]) {
    command(s, seat, { id: '折签盒', h: 0 })
    command(s, seat, { id: '补鞋印签', h: 0 })
    assert.equal(s.money, money - 18)
    assert.equal(s.ledger.reprintedMarks, 1)
    assert.equal(s.printer.roll.length, 148)
    assert.equal(b.at, at)
    assert.ok(a.at > s.time)
  }
})
test('鞋印跟签走，退签读档保留，撤单只清本单', () => {
  const s = rush(),
    a = s.printer.roll[0],
    b = s.printer.roll.find((l) => l.id !== a.id)
  tread(s, a)
  tread(s, b)
  act(s, '标签机', 0)
  assert.ok(s.hands[0].strip[0].scuffed)
  assert.equal(markedCount(s), 1)
  act(s, '标签机', 0)
  const next = room(JSON.parse(JSON.stringify(s)))
  assert.equal(markedCount(next), 2)
  expire(next, a.id)
  assert.equal(markedCount(next), 1)
  assert.deepEqual(next.shoeMarks, {})
})
