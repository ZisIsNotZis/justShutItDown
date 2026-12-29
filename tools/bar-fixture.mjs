import assert from 'node:assert/strict'
import { relayAssignment } from '../src/roster.js'
import { runFestival } from './sim/simulate-festival.mjs'
import { act } from '../src/shop.js'
import { moveStation } from '../src/layout.js'
export function barShop() {
  const base = runFestival().s
  for (const id of [
    '次日',
    '接校庆',
    '动线屏',
    '当班手环',
    '计件器',
    '请店员',
    '店员装袋',
    '店员补冰',
    '阀旁接杯',
    '临期先递',
    '请备料员',
    '店员备瓜',
    '店员收奶',
    '店员订奶',
    '店员干珠',
    '店员煮珠',
  ])
    act(base, id, 0)
  act(base, '店员奶糖', 1)
  moveStation(base, '标签机')
  return base
}

export function finishFestival(base, relay, leftEvery, afterBatch) {
  const s = structuredClone(base)
  for (const id of ['读签头', '摇茶机', '装压盖', '改装封膜']) act(s, id, 0)
  if (relay) {
    for (let i = 0; i < relayAssignment; i++) act(s, '接杯区域', 0)
    assert.equal(s.staff.assignment, relayAssignment)
  }
  for (const dest of ['左盖仓', '右盖仓', '压盖开关', '压盖开关']) {
    act(s, '另买卷膜', 1)
    act(s, dest, 1)
  }
  const result = runFestival(s, true, 1, false, 'manual', {
    physical: true,
    pickupPad: (_, n) => (leftEvery && n % leftEvery === 0 ? 3 : 2),
    reader: true,
    giveWay: [],
    drain: true,
    finishCrew: true,
    pipeline: true,
    teach: true,
    help: true,
    afterBatch,
  })
  return result
}
