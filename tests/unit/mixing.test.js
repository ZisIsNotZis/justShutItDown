import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore, act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { motorStroke } from '../../src/shaker.js'
import { milkBands, mixProgress } from '../../src/mixing.js'
import { stratified } from '../../src/drinks.js'

function near(x, y) {
  assert.ok(Math.abs(x - y) < 1e-8, x + ' ≠ ' + y)
}
test('上下两种倒法都从交界处混开，茶奶总高不变，三段无缝', () => {
  for (const below of [true, false])
    for (let n = 0; n <= 100; n++) {
      const b = milkBands({ milkBelow: below }, 0.06, 0.088, n / 100)
      near(b.milk + b.blend + b.tea, 0.148)
      near(b.blend, (0.148 * n) / 100)
      near(b.blendY, below ? b.milk : b.tea)
      near(b.blendY + b.blend, below ? b.teaY : b.milkY)
    }
})
test('沿冰倒茶，第一摇即破层，半程放上机器读档续摇，画面无倒退', () => {
  let s = fresh()
  s.money = 100
  act(s, '摇茶机', 0)
  const c = (s.hands[0] = {
    ...cup(),
    milk: 130,
    ice: true,
    sugar: 2,
    tea: 220,
    topTea: 220,
    lid: true,
    until: 80,
  })
  assert.ok(stratified(c))
  act(s, '摇匀', 0)
  assert.ok(!stratified(c))
  near(mixProgress(c, s.time), 0)
  tick(s, 0.11)
  near(mixProgress(c, s.time), 0.125)
  act(s, 11, 0)
  let last = 0.125
  for (let i = 0; i < 82; i++) {
    if (i === 17) s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 0.01)
    const x = s.slots[11]
    assert.equal(x.milkBelow, true)
    const p = mixProgress(x, s.time, motorStroke(s, 11))
    assert.ok(p >= last - 1e-8 && p - last < 0.022)
    last = p
  }
  near(last, 1)
  assert.equal(s.slots[11].shakes, 4)
})
