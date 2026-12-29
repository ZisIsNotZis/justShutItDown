import { earned, open } from './simulate-office.mjs'
import { act, tick } from '../../src/shop.js'
import assert from 'node:assert/strict'

export function station() {
  const s = earned()
  open(s)
  for (const id of [
    '动线屏',
    '制冰机',
    '加冰',
    '请店员',
    '店员装袋',
    '接杯区域',
    '接杯区域',
  ])
    act(s, id, 0)
  return s
}
// Isolate the carry and packing work by putting four ready tea bases on the left.
export function supply(s, start = 3) {
  for (let i = start; i < start + 4; i++) {
    act(s, '取杯', 0)
    Object.assign(s.hands[0], {
      tea: 300,
      fruit: true,
      hits: 4,
      until: s.time + 150,
    })
    act(s, '标签机', 0)
    act(s, i, 0)
    assert.ok(s.slots[i]?.label)
  }
}
export function until(s, done) {
  const end = s.time + 70
  while (!done()) {
    assert.ok(s.time < end, s.staff.task)
    tick(s, 0.1)
  }
}
export function compare() {
  const s = station()
  supply(s)
  until(s, () => s.served === 4)
  act(s, '动线留样', 0)
  for (const id of ['撑袋架', '整摞袋', '撑袋架']) act(s, id, 0)
  supply(s)
  until(s, () => s.served === 8)
  act(s, '请店员', 0)
  return s
}

// Same four tea bases and bag opener in each segment. Only move the pickup row.
export function compareRows() {
  const s = station()
  for (const id of ['撑袋架', '整摞袋', '撑袋架']) act(s, id, 0)
  supply(s)
  until(s, () => s.served === 4)
  act(s, '动线留样', 0)
  act(s, '接杯区域', 0)
  supply(s, 8)
  until(s, () => s.served === 8)
  act(s, '请店员', 0)
  return s
}
