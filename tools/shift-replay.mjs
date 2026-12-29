import { act, tick } from '../src/shop.js'
import { reload } from './sim/simulate-sports.mjs'
import { resetStations } from '../src/simulate-prep.js'
import { latteMorning, makeLatte } from './sim/simulate-regular.mjs'
import assert from 'node:assert/strict'
export function nextShift(previous, conserve = false) {
  let s = reload(previous)
  const use = (id) => act(s, id, 0)
  const close = () => {
    const msg = use('打烊')
    assert.equal(s.phase, 'closed', msg)
    use('次日')
    s = reload(s)
  }
  resetStations(s)
  for (const id of ['清锅', '收奶', '奶架', '订茶', '订奶', '订杯']) use(id)
  close()
  for (const id of [
    '收茶',
    '茶包',
    '收奶',
    '奶架',
    '收奶',
    '奶架',
    '收杯',
    '取杯',
    '接单开关',
  ])
    use(id)
  while (s.book.queue.length < 2 && s.time < 80) tick(s, 0.1)
  use('接单开关')
  latteMorning(s, conserve ? 1 : 3)
  for (let i = 0; i < 2; i++) {
    makeLatte(s)
    use('出餐')
  }
  assert.equal(s.served, 2)
  resetStations(s)
  close()
  latteMorning(s, conserve ? 2 : 3)
  assert.equal(s.cupStock, 8)
  assert.equal(s.syrup.left, 5)
  return s
}
