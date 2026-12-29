import { fresh, act, tick, restore } from '../src/shop.js'
import { recipe } from '../src/drinks.js'
import { clearOldMelons } from '../src/simulate-prep.js'
import assert from 'node:assert/strict'
// Customer lifecycle fixture. Finished cups isolate collection from production.
export function openAccount(s) {
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  return s.book.queue[0]
}
export function serveAccount(s, delay = 0, order = openAccount(s)) {
  const o = order
  tick(s, o.pickupAt - s.time + delay)
  const qty = o.qty
  for (let i = 0; i < qty; i++) {
    const l = o.items?.[i] ?? o
    const { tea, milk, pearls } = recipe(l)
    s.hands[0] = {
      tea,
      milk,
      pearls,
      sugar: l.sugar,
      ice: l.ice,
      lid: true,
      shakes: 4,
    }
    act(s, '标签机', 0)
    const msg = act(s, '出餐', 0)
    assert.equal(s.hands[0], null, msg)
  }
  return o
}
export function tomorrow(s) {
  clearOldMelons(s)
  const msg = act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', msg)
  act(s, '次日', 0)
  return restore(JSON.parse(JSON.stringify(s)))
}
export function accounts() {
  const s = fresh()
  s.book.off = { melon: true }
  s.book.serial = 4
  s.book.people = {
    楼上会计: {
      drink: 'jasmine',
      ice: false,
      sugar: 0,
      back: 1,
      reservedFrom: 4,
      streak: 3,
      visits: 3,
    },
  }
  serveAccount(s)
  return tomorrow(s)
}
