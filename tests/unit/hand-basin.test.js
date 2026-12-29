import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
test('空格只洗空手，不抢工具槽，不重复记账', () => {
  const s = fresh()
  s.clean.hands = [true, true]
  s.clean.cycle = 1
  s.hands[1] = { tool: '抹布' }
  act(s, '双手洗净', 0)
  assert.deepEqual(s.clean.hands, [true, true])
  s.hands[1] = null
  act(s, '双手洗净', 0)
  act(s, '双手洗净', 0)
  assert.equal(s.clean.cycle, 1)
  assert.equal(s.ledger.handRinses, 1)
  assert.deepEqual(s.clean.hands, [false, false])
})
test('搭档在清洗站才能洗，主机手上的污染保留', () => {
  const s = room(fresh())
  s.clean.hands[0] = true
  s.partner.dirty = [true, true]
  const wash = () => command(s, 1, { id: '双手洗净', h: 0 })
  s.positions[1].x = -3
  wash()
  assert.deepEqual(s.partner.dirty, [true, true])
  s.positions[1].x = 2.94
  wash()
  assert.deepEqual(s.partner.dirty, [false, false])
  assert.ok(s.clean.hands[0])
})
test('小禾送完厨余和纸板，双手一起洗，途中恢复后只记一次', () => {
  let s = fresh()
  s.supply.flats = 18
  s.prep.rinds = 4
  act(s, '请备料员', 0)
  act(s, '店员清皮', 0)
  act(s, '店员清皮', 1)
  for (
    let i = 0;
    i < 400 && !(s.prepper.task === '洗双手' && s.prepper.progress >= 2);
    i++
  )
    tick(s, 0.1)
  assert.equal(s.prepper.task, '洗双手')
  assert.deepEqual(s.prepper.dirty, [true, true])
  s = restore(structuredClone(s))
  tick(s, 2)
  assert.deepEqual(s.prepper.dirty, [false, false])
  assert.equal(s.ledger.handRinses, 1)
})
