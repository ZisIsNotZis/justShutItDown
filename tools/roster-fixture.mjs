import { act } from '../src/shop.js'
import { financed } from './sim/simulate-finance.mjs'
import assert from 'node:assert/strict'

export function twoRosters(s) {
  if (!s) {
    s = financed(false).s
    act(s, '次日', 0)
  }
  // A quiet shift between two busy ones. Both receipts are produced by
  // the actual hiring and closing actions rather than editing the roster.
  for (const id of [
    '请店员',
    '接杯区域',
    '店员装袋',
    '请备料员',
    '店员管茶',
    '打烊',
    '次日',
  ])
    act(s, id, 0)
  assert.equal(s.day, 8)
  return s
}
