import { fresh, act, restore } from '../src/shop.js'
import { cup } from '../src/prep.js'
import assert from 'node:assert/strict'
export function overnight() {
  const s = fresh()
  s.money = 240
  for (const i of [3, 4, 9, 21]) s.slots[i] = { ...cup(), tea: 200 }
  s.slots[7] = cup()
  act(s, '打烊', 0)
  const t = restore(JSON.parse(JSON.stringify(s)))
  act(t, '次日', 0)
  act(t, '请店员', 0)
  assert.equal(t.day, 2)
  return t
}
