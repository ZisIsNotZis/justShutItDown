import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { handover } from '../../tools/mixed-sugar.mjs'
import { bottleMotion, bottleX, rackY, rackZ } from '../../src/bottle-motion.js'
test('不同库存下按实际格取瓶，接触前后手位连续，读档从同一格抽出', () => {
  for (const full of [1, 3, 5]) {
    let s = handover()
    s.syrup = { ...s.syrup, left: 0, full, empty: 5 - full }
    act(s, '店员奶糖', 1)
    for (
      let i = 0;
      i < 90 && !(s.staff.task === '取整糖瓶' && s.staff.progress === 4);
      i++
    )
      tick(s, 0.1)
    const w = s.staff
    assert.equal(w.progress, 4)
    tick(s, w.next - s.time - 0.00001)
    const before = bottleMotion(s, w)
    tick(s, 0.00002)
    const after = bottleMotion(s, w)
    assert.equal(w.hands[0].count, 20)
    assert.equal(after.x, bottleX(full - 1))
    for (const [key, target] of Object.entries({
      y: rackY,
      z: rackZ,
      reach: 1,
      drop: 0.42,
    })) {
      assert.ok(Math.abs(after[key] - target) < 1e-6)
      assert.ok(Math.abs(before[key] - after[key]) < 1e-6)
    }
    s = restore(JSON.parse(JSON.stringify(s)))
    assert.deepEqual(bottleMotion(s, s.staff), after)
    tick(s, 0.14)
    const clear = bottleMotion(s, s.staff)
    assert.ok(clear.z < rackZ - 0.15)
    assert.ok(clear.y < 0.54)
    tick(s, 0.3)
    assert.equal(bottleMotion(s, s.staff), undefined)
  }
})
