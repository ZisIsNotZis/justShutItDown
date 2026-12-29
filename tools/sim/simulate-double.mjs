import assert from 'node:assert/strict'
import { runSports, reload } from './simulate-sports.mjs'
import { act } from '../../src/shop.js'
import { line } from './simulate-line.mjs'
import { neighbors } from './simulate-neighbors.mjs'
function doubleMorning(rush, seed) {
  const s = neighbors(seed)
  assert.equal(s.book.office.qty, 100)
  act(s, '订瓜', 0)
  if (rush) act(s, '急单先印', 0)
  return s
}
export function afterSports(rush = true, seed) {
  const s = runSports(true, doubleMorning(rush, seed))
  assert.equal(s.book.queue[0].left, 100)
  for (const id of [
    '订茶',
    '清锅',
    '取茶渣',
    '倒掉',
    '扎袋',
    '厨余桶',
    '清洗站',
  ])
    act(s, id, 0)
  return reload(s)
}
export function doubleShift(rush = true, seed) {
  const s = afterSports(rush, seed)
  const sports = s.time
  const result = line({ s, rolling: true })
  return { ...result, sports }
}
