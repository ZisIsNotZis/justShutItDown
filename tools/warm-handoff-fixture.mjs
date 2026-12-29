import { warmRun } from './sim/simulate-warm.mjs'
import { act, tick } from '../src/shop.js'
import { cup } from '../src/prep.js'
import assert from 'node:assert/strict'

export function partial(count = 2) {
  const s = warmRun()
  const o = s.book.queue.at(-1)
  assert.equal(o.qty, 12)
  assert.equal(o.guest, '跑团老秦')
  tick(s, o.pickupAt - s.time)
  act(s, '打包袋', 0)
  act(s, '甲位', 0)
  for (let n = 1; n <= count; n++) {
    const label = { ...o.items[n - 1], id: o.id, n, qty: o.qty }
    s.hands[0] = {
      ...cup(),
      label,
      lid: true,
      milk: 130,
      tea: 240,
      heatMix: 1,
      sugar: label.sugar,
      until: s.time + (n === 1 ? 120 : 200),
      coolAt: s.time + 40 + (n === 1 ? 50 : 14),
    }
    act(s, '甲位', 0)
  }
  return s
}

export function coolingBag() {
  const s = partial(4)
  const o = s.book.queue.at(-1)
  s.book.queue = [o]
  o.pickupAt = s.time + 15
  const b = s.bays.甲位
  b.cups.forEach((c, i) => (c.coolAt = s.time + 40 + (i === 1 ? 16 : 50)))
  b.pockets = [0, 3, 1, 2]
  return s
}
