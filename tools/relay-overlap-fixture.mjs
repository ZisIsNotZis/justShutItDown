import { fresh, act, tick } from '../src/shop.js'
import assert from 'node:assert/strict'

export function twoBags() {
  const s = fresh()
  s.book.visits = 3
  s.book.contracts = 0
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 3)
  for (const bay of ['甲位', '乙位']) {
    act(s, '打包袋', 0)
    act(s, bay, 0)
    for (let i = 0; i < 2; i++) {
      act(s, '取杯', 0)
      act(s, '标签机', 0)
      Object.assign(s.hands[0], {tea: 300, fruit: true, hits: 4, lid: true, ice: true})
      act(s, bay, 0)
      assert.equal(s.hands[0], null)
    }
  }
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], {tea: 300, fruit: true, hits: 4, lid: true, ice: true})
  act(s, 12, 0)
  act(s, '甲位', 0)
  act(s, '乙位', 1)
  assert.deepEqual(s.hands.map(b => b.cups.length), [2, 2])
  return s
}
