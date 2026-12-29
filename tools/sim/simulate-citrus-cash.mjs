import assert from 'node:assert/strict'
import { wage } from '../../src/staff.js'
import { career } from './simulate-career.mjs'
import { earnLemon } from './simulate-lemon.mjs'
import { act, tick, restore } from '../../src/shop.js'

// A repeatable customer history, not a forecast. Other seeds may bring a
// different local or no buyer when the shop only lists one flavour.
export function earnedRow(seed = 1, fullPot = false) {
  const { s } = career({ shifts: 5, openingSeed: seed })
  return earnLemon(4, seed, 'melonLemon', 2, s, fullPot)
}
export function prepareInvestment(
  initial,
  { machine = true, motor = machine, hire = false } = {},
) {
  const s = restore(JSON.parse(JSON.stringify(initial)))
  const use = (id) => act(s, id, 0)
  use('收柠檬')
  tick(s, 24)
  use('收柠檬')
  use('洗瓜')
  tick(s, 2.5)
  use('洗瓜')
  use('柠檬架')
  assert.equal(s.citrusStock?.place, 'rack')
  if (motor) use('装电切')
  if (machine) {
    for (const id of ['五杯锤', '偏心锤头']) use(id)
    assert.ok(s.press?.rim)
  }
  if (hire) {
    assert.ok(s.money >= wage)
    use('请店员')
    use('店员装袋')
    assert.ok(s.staff)
  }
  return s
}
