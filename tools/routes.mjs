import { prepareFive } from '../src/simulate-prep.js'
// Counter-centred movement baseline. No turns, reach shortcuts or reaction delays.
import { stationPoint, moveStation } from '../src/layout.js'
import { pads } from '../src/prep.js'
import { fresh, act } from '../src/shop.js'
import assert from 'node:assert/strict'
const where = {
  切瓜: -3,
  暴锤: -1.1,
  五连杯: -2.16,
  瓜盆: -1.54,
  接瓜盒: -2.4,
  捣棒: -0.92,
}
const row = [3, 4, 5, 6, 7]
for (const style of [
  '逐杯',
  '双手',
  '批量',
  '同扫',
  '逐杯换位',
  '双手换位',
  '同扫换位',
]) {
  const s = fresh()
  if (style.endsWith('换位')) {
    for (const id of ['取杯', '后台', '加瓜', '左二', '取杯', '左一'])
      moveStation(s, id)
    assert.equal(s.layout.取杯, '左一')
  }
  let x = -3,
    travel = 0,
    hits = 0
  function doAt(id, h = 0) {
    const pos = stationPoint(s, id)?.[0] ?? where[id] ?? pads[id][0]
    travel += Math.abs(pos - x)
    x = pos
    act(s, id, h)
    hits++
  }
  prepareFive(s)
  const sweep = style.startsWith('同扫')
  const tray = s.prep.catchDates.length ? '接瓜盒' : '瓜盆'
  if (style === '批量' || sweep) {
    doAt('五连杯')
    doAt(tray, 1)
    if (sweep) {
      for (const i of row) {
        doAt(i)
        doAt(i, 1)
      }
    } else {
      for (const i of row) doAt(i)
      for (const i of row.toReversed()) doAt(i, 1)
    }
    doAt(tray, 1)
    doAt('捣棒')
    for (const i of row) for (let j = 0; j < 4; j++) doAt(i)
    doAt('捣棒')
  } else {
    if (tray === '接瓜盒') {
      doAt(tray)
      doAt('加瓜')
      doAt(tray)
    }
    const width = style.startsWith('逐杯') ? 1 : 2
    for (let i = 0; i < 5; i += width) {
      const group = row.slice(i, i + width)
      for (const station of ['取杯', '加瓜', '暴锤'])
        group.forEach((_, hand) => {
          for (let j = 0; j < (station === '暴锤' ? 4 : 1); j++)
            doAt(station, hand)
        })
      group.forEach((pad, h) => doAt(pad, h))
    }
  }
  travel += Math.abs(x)
  assert.ok(row.every((i) => s.slots[i].hits === 4))
  assert.deepEqual(s.hands, [null, null])
  assert.equal(s.melon, 0)
  assert.equal(s.prep.catchDates.length, 0)
  console.log(style, travel.toFixed(2) + ' m', hits + ' 次工位动作')
}
