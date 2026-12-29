import { stagedFruit } from './portion-fixture.mjs'
import { act, tick } from '../src/shop.js'

export function stagedRow() {
  const s = stagedFruit()
  s.money = 500
  for (const id of [
    '五杯锤',
    '大口阀',
    '联动泵',
    '定量壶嘴',
    '读签秤',
    '店员分瓜',
  ])
    act(s, id, 0)
  tick(s, 13)
  Object.assign(s.jug.dock, { tea: 1500, until: s.time + 180 })
  return s
}

export function inletRow() {
  const s = stagedRow()
  act(s, '定量阀', 0)
  s.jug.dock.tea = 0
  delete s.jug.dock.until
  s.tea = 1500
  s.teaDate = s.time + 120
  return s
}
