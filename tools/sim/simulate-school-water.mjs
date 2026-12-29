import { overlap } from './simulate-overlap.mjs'
import { act } from '../../src/shop.js'
import { line } from './simulate-line.mjs'
import { startShift, reload } from './simulate-sports.mjs'
import { runFestival } from './simulate-festival.mjs'
import { prepReport } from '../../src/prep-screen.js'
import assert from 'node:assert/strict'

export function schoolAfterOverlap() {
  const s = reload(overlap({ hold: true }).s)
  for (const id of [
    '次日',
    '上架latte',
    '上架jasmine',
    '接校庆',
    '小叶接0',
    '撑袋架',
    '算缺口',
    '按单烧水',
  ])
    act(s, id, 0)
  assert.equal(s.day, 7)
  assert.equal(s.boiler.limit, 48)
  return s
}
export function schoolWater(start, leadMl, water) {
  const s = reload(start)
  const { quote } = prepReport(s)
  let shortage
  const result = runFestival(s, true, 1, false, 'paid', {
    cupPlan: quote.cups,
    leadMl,
    water,
    onShort(s, number, litres) {
      assert.ok(!shortage)
      shortage = { number, litres, state: structuredClone(s) }
    },
  })
  return { ...result, quote, shortage }
}

export function doubleBooking(start, reach, parallel = false, observe = {}) {
  let s = reload(start)
  for (const id of ['小叶接100', '按单烧水', '订茶']) act(s, id, 0)
  assert.equal(s.boiler.limit, 78)
  startShift(s)
  line({
    s,
    rolling: true,
    byStock: true,
    keepOpen: true,
    reach,
    physical: true,
    advance: true,
  })
  assert.equal(s.served, 100)
  s = reload(s)
  return runFestival(s, true, reach, true, 'manual', {
    ...observe,
    parallel,
    water: 'extra',
    physical: true,
  }).s
}
