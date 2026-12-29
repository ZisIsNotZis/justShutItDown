import test from 'node:test'
import assert from 'node:assert/strict'
import { asSeat, room } from '../../src/coop.js'
import { deliveredShop, act } from '../../src/shop.js'
import { openingLane } from '../../src/opening-note.js'
import { firstShift, prompt } from '../../tools/sim/simulate-pair-opening.mjs'

test('新店两席从拆箱到首杯，阀下交棒，任一人暂离都能接手', () => {
  const { s, log } = firstShift()
  assert.equal(s.served, 1, JSON.stringify(log))
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.ledger.spilled, 0)
  assert.equal(s.prep.board, null)
  assert.equal(s.melon, 4)
  assert.equal(log.flat().filter((id) => id === '取杯').length, 1)
  assert.ok(log[0].includes('暴锤') && log[1].includes('茶阀'))
})

test('先拿货的一边接手该工序，换手后按当下持物判断，临时缺人不分工', () => {
  const s = room(deliveredShop(2))
  act(s, '收货', 0)
  assert.equal(prompt(s, 0)[0], '取瓜')
  assert.equal(prompt(s, 1)[0], '烧水机')
  asSeat(s, 1, () => act(s, '收茶', 0))
  assert.equal(prompt(s, 1)[0], '茶包')
  assert.equal(prompt(s, 0)[0], '取瓜')
  assert.equal(openingLane(s, null), undefined)
})

test('两席分别放慢备料和做杯，仍只拿一个杯，茶和瓜不重做', () => {
  for (const seat of [0, 1]) {
    for (const interval of [2, 3, 4]) {
      const { s, log } = firstShift(false, seat, interval)
      assert.equal(s.served, 1, JSON.stringify(log))
      assert.equal(s.ledger.errors + s.ledger.spilled, 0)
      assert.equal(s.ledger.water, 1)
      assert.equal(s.melon, 4)
      assert.equal(log.flat().filter((id) => id === '取杯').length, 1)
    }
  }
})
