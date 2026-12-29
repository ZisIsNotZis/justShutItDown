import { clearOldMelons } from '../../src/simulate-prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
function visit(s) {
  act(s, '接单开关', 0)
  tick(s, 34)
  act(s, '接单开关', 0)
  return s.book.queue.find((o) => !o.admin)
}
function tomorrow(s) {
  tick(s, 200)
  clearOldMelons(s)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.phase, 'prep')
}
test('保安连买两天后按原口味带两杯，丢单后隔两天再来', () => {
  let s = fresh()
  for (let i = 0; i < 2; i++) {
    const o = visit(s)
    assert.equal(o.guest, '小区保安')
    s.hands[0] = { tea: 300, fruit: true, hits: 4, ice: true, lid: true }
    act(s, '标签机', 0)
    act(s, '出餐', 0)
    assert.equal(s.served, 1)
    tomorrow(s)
    s = restore(JSON.parse(JSON.stringify(s)))
  }
  const pair = visit(s)
  assert.equal(pair.qty, 2)
  assert.equal(pair.drink, 'melon')
  assert.equal(pair.ice, true)
  assert.match(pair.note, /同事/)
  tomorrow(s)
  for (let i = 0; i < 2; i++) {
    assert.notEqual(visit(s).guest, '小区保安')
    tomorrow(s)
  }
  const retry = visit(s)
  assert.equal(retry.guest, '小区保安')
  assert.equal(retry.qty, 1)
  assert.match(retry.note, /白等/)
})
test('高口碑满队列不出现同一人两次，常客档案有界', () => {
  const s = fresh()
  s.book.trust = 10
  act(s, '接单开关', 0)
  for (let i = 0; i < 1680; i++) {
    tick(s, 1)
    const names = s.book.queue.map((o) => o.guest)
    assert.equal(new Set(names).size, names.length)
  }
  assert.equal(Object.keys(s.book.people).length, 4)
})
