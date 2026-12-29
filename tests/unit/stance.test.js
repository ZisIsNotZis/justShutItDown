import assert from 'node:assert/strict'
import test from 'node:test'
import { stance, rememberStance, handsAtPause } from '../../src/stance.js'
import { act, openingShop, restore } from '../../src/shop.js'
import { packSave, unpackSave } from '../../src/saves.js'

const cam = {
  position: { x: -3.8, z: 1.55 },
  rotation: { y: -Math.PI, x: -0.341 },
}
const here = { x: -3.8, z: 1.55, yaw: -Math.PI, pitch: -0.341 }
test('新店与无站位的老档使用默认落点，后场姿态随备份导出恢复', () => {
  const s = openingShop()
  assert.equal(stance(s), undefined)
  rememberStance(s, cam)
  assert.deepEqual(stance(unpackSave(packSave(s))), here)
  assert.deepEqual(stance(restore(JSON.parse(JSON.stringify(s)))), here)
})
test('兼容定量出料时的旧站位，停止出料不丢视角', () => {
  const s = { hands: [null, { dose: {} }], dosePose: here }
  assert.deepEqual(stance(s), here)
  rememberStance(s, cam)
  assert.equal(s.stance, undefined)
  delete s.hands[1].dose
  rememberStance(s, cam)
  assert.equal(s.dosePose, undefined)
  assert.deepEqual(stance(s), here)
})
test('异常存档不把玩家放进后柜和墙外', () => {
  const read = (patch) =>
    stance({ hands: [null, null], stance: { ...here, ...patch } })
  for (const bad of [
    { x: 10 },
    { z: 0 },
    { yaw: Infinity },
    { pitch: '0' },
    { pitch: -3 },
  ])
    assert.equal(read(bad), undefined)
  assert.equal(read({ x: 0, z: 3.2 }).z, 2.59)
  assert.equal(read({ x: -1.6, z: 3.1 }).z, 2.64)
  assert.equal(read({ x: -2.7, z: 3.1 }).z, 2.55)
  assert.equal(read({ x: -4, z: 3.1 }).z, 2.67)
})
test('回店提示保留左右手杯号与袋内件数，双手搬货只报一次', () => {
  const hands = [{ label: { id: 2, n: 3 } }, { tool: '打包袋', cups: [{}, {}] }]
  assert.equal(
    handsAtPause({ hands }),
    '左手拿着 #2 的 3 号杯，右手袋里有 2 杯',
  )
  assert.equal(
    handsAtPause({ hands: [{ tool: '瓜箱' }, { tool: '托箱' }] }),
    '双手抱着瓜箱',
  )
})

test('打烊读档保留后场视角，次日重开从前台开始，与回车到店一致', () => {
  const s = openingShop()
  s.phase = 'closed'
  rememberStance(s, cam)
  const saved = restore(structuredClone(s))
  assert.deepEqual(stance(saved), here)
  act(saved, '次日', 0)
  assert.equal(saved.phase, 'prep')
  assert.equal(stance(restore(structuredClone(saved))), undefined)
})
