import test from 'node:test'
import assert from 'node:assert/strict'
import { four } from '../../tools/sim/simulate-four.mjs'
import { clearance } from '../../src/aisle.js'

test('双人分茶、阿满接杯、小禾端瓜同时进行，45 秒后玩家让路', () => {
  const depths = [1, 1.28, 1.54, 1.8, 2.1]
  const counts = []
  for (const a of depths) {
    let full = 0
    for (const b of depths)
      for (const delay of [0, 8, 20]) {
        const r = four(a, b, delay)
        const details = JSON.stringify(r)
        assert.ok(r.overlap > 0, details)
        assert.ok(r.min >= clearance - 1e-7, details)
        assert.equal(r.remaining, 0, details)
        assert.equal(r.served, 5, details)
        assert.equal(r.moved, 5, details)
        assert.equal(r.returned, true, details)
        assert.equal(r.revenue, 3500, details)
        assert.equal(r.errors, 0, details)
        if (r.at45 === 5) full++
        if (a === 1.54 && b === 1.54) assert.equal(r.at45, 5, details)
        if (a === 1 && b === 1) assert.equal(r.at45, 0, details)
      }
    counts.push(full)
  }
  console.log('按持壶玩家站位分组，45 秒内交齐的组数', counts)
})
