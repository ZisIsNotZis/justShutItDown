import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { spareBench, moveStation } from '../../src/layout.js'
import { stagedBench } from '../../tools/bench-shift.mjs'
import { handoffRow } from '../../src/staff.js'
test('五个空台只有露出的两垫能交接，阿满绕到正确一面。双手中途读档不多取一杯', () => {
  for (const module of [null, '加瓜', '取杯', '加冰', '封杯']) {
    let s = stagedBench(module, false)
    const pair = spareBench(s)
    tick(s, 19)
    assert.ok(pair.every((i) => s.slots[i]))
    assert.equal(s.staff.packed, undefined)
    assert.ok(!handoffRow(s, s.book.queue[1]).includes(pair[0]))
    act(s, '空台接杯', 1)
    assert.deepEqual(
      handoffRow(s, s.book.queue[1]).filter((i) => i >= 13),
      pair,
    )
    for (let i = 0; i < 120 && !s.staff.hands.some(Boolean); i++) tick(s, 0.1)
    assert.equal(s.staff.hands.filter(Boolean).length, 1)
    assert.equal(s.staff.back, !module)
    assert.ok(Math.abs(s.staff.z - (module ? 1.12 : 2.24)) < 0.01)
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 25)
    assert.equal(s.staff.packed, 2)
    assert.equal(s.monitor.current.carry.bench.starts, 1)
    assert.equal(s.monitor.current.trips.pairs, 1)
    assert.equal(s.blackPot.ml, 500)
    assert.deepEqual(
      s.bays.甲位.cups.map((c) => c.label.n),
      [3, 4],
    )
  }
})
test('抬台暂停接杯，台上有杯不能压住。撤派时只做完手里那杯', () => {
  const s = stagedBench(null)
  moveStation(s, '加冰')
  assert.equal(spareBench(s), undefined)
  tick(s, 20)
  assert.equal(s.staff.packed, undefined)
  assert.match(moveStation(s, '后台'), /移走/)
  moveStation(s, '右一')
  for (let i = 0; i < 80 && !s.staff.hands.some(Boolean); i++) tick(s, 0.1)
  assert.ok(s.staff.hands.some(Boolean))
  act(s, '空台接杯', 1)
  tick(s, 22)
  assert.equal(s.staff.packed, 1)
  assert.equal(s.slots[22].label.n, 4)
  assert.equal(s.blackPot.ml, 750)
})
