import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../../src/shop.js'
import { heldCupHints } from '../../src/held-cups.js'

function frozen(n, left) {
  return {
    label: { id: 2, n, qty: 2, drink: 'slush', sugar: 1, ice: true },
    lid: true,
    fruit: true,
    blended: true,
    hits: 4,
    tea: 150,
    ice: 3,
    sugar: 1,
    slushUntil: left,
  }
}
test('两杯冰沙各自融化，换手跟杯，废签不催交', () => {
  const s = fresh()
  s.time = 12
  s.hands = [frozen(1, 11), frozen(2, 23)]
  const { lines } = heldCupHints(s)
  assert.match(lines[0], /左手.*已化/)
  assert.match(lines[1], /右手.*还剩 11 秒/)
  s.hands.reverse()
  s.hands[1].label.void = true
  const next = heldCupHints(s)
  assert.match(next.lines[0], /左手.*还剩 11 秒/)
  assert.match(next.lines[1], /右手.*废签/)
})
test('混层杯找换签时保留另一杯的交付时间，过期后不再催交', () => {
  const s = fresh()
  s.hands = [
    { label: { drink: 'snow', id: 3, n: 1, qty: 1 }, tea: 220 },
    frozen(2, 23),
  ]
  const { lines } = heldCupHints(s)
  assert.match(lines[0], /雪线已混/)
  assert.match(lines[1], /还剩 23 秒/)
  s.hands[1].until = 0
  assert.match(heldCupHints(s).lines[1], /回收/)
})
