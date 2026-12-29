import test from 'node:test'
import assert from 'node:assert/strict'
import { boilerEvents } from '../../src/boiler-audio.js'
import { boiler, power, heat, refillSwitch, drawWater } from '../../src/boiler.js'

test('听着热水机离开台面，停补保留半格，烧满停机，取水再补', () => {
  const s = { day: 1, boiler: boiler(), ledger: {}, hands: [null, null] }
  const sample = boilerEvents()
  const check = (running, changed = false, filled = false) =>
    assert.deepEqual(sample(s), { running, changed, filled })
  check(false)
  power(s, 0)
  check(true, true)
  heat(s, 1)
  refillSwitch(s, 1)
  check(false, true)
  heat(s, 10)
  check(false)
  refillSwitch(s, 0)
  check(true, true)
  heat(s, 1)
  check(true, false, true)
  check(true)
  heat(s, 8)
  check(false, false, true)
  check(false)
  drawWater(s, 3)
  check(true)
  power(s, 0)
  check(false, true)
})
test('暂停、切日、打烊后不补播离开时的水声，读档按当前状态续烧', () => {
  const sample = boilerEvents()
  const s = { day: 1, boiler: boiler(), ledger: {}, hands: [null, null] }
  sample(s)
  assert.equal(sample(null), undefined)
  power(s, 1)
  heat(s, 4)
  assert.deepEqual(sample(s), { running: true, filled: false, changed: false })
  s.day++
  heat(s, 2)
  assert.equal(sample(s).filled, false)
  s.phase = 'closed'
  assert.equal(sample(s), undefined)
})
