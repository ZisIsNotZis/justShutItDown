import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compare, run } from '../../tools/sim/simulate-recovery.mjs'
import { act, fresh, tick } from '../../src/shop.js'
import { guide } from '../../src/guide.js'

test('奶盒置于右手时，跟单区分冷柜已满、可入柜与离柜超时', () => {
  const s = fresh()
  act(s, '订奶', 1)
  tick(s, 24)
  act(s, '收奶', 1)
  assert.equal(guide(s)[0], '收奶')
  act(s, '鲜奶', 0)
  assert.equal(guide(s)[0], '奶架')
  assert.match(guide(s)[1], /右键/)
  tick(s, 90)
  assert.equal(guide(s)[0], '倒掉')
})
test('四架空的第 52 组客序能洗掉干结的捣棒，做完第六单收班', () => {
  const shift = run(52, '四架空', 6)
  assert.equal(shift.reason, '')
  assert.ok(shift.served >= 6)
  assert.ok(shift.rodWashes > 0)
  assert.equal(shift.missed, 0)
})
test('看板各组现金回正数、最低净现金与欠款峰值来自完整回放，未完成单独统计', () => {
  const board = readFileSync(
    new URL('../../dashboard.html', import.meta.url),
    'utf8',
  )
  const rows = JSON.parse(
    board.match(
      /<script id="recovery-data" type="application\/json">([^<]+)</,
    )[1],
  )
  assert.equal(rows.length, 12)
  for (const stock of ['寄售奶', '空奶柜', '四架空'])
    for (const n of [3, 4, 5, 6]) {
      const actual = compare(stock, n)
      assert.deepEqual(actual.failures, [])
      assert.equal(actual.done, 128)
      assert.equal(actual.errors + actual.missed, 0)
      assert.deepEqual(
        rows.find((r) => r.stock === stock && r.orders === n),
        actual,
      )
    }
})
