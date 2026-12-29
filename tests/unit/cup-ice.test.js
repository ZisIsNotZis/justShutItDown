import { guide } from '../../src/guide.js'
import { bookedShop } from '../../tools/sim/simulate-slush.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {
  iceHintForCup,
  cubeLife,
  slushLife,
  meltWater,
  solidFraction,
} from '../../src/cup-ice.js'
import { liquidView } from '../../src/slosh.js'
import { act, tick, restore } from '../../src/shop.js'
import { prepared } from '../../tools/velvet-fixture.mjs'
import { packSave, unpackSave } from '../../src/saves.js'
import { volume, errorFor } from '../../src/drinks.js'
import { strokeTime, blendSeconds } from '../../src/blender.js'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b)
test('先后加冰各有时钟，融水仍占杯容，读档和补冰不刷新旧冰', () => {
  let s = prepared('slush')
  const start = s.time
  act(s, '加冰', 0)
  tick(s, 60)
  s = unpackSave(packSave(s))
  act(s, '制冰机', 0)
  tick(s, 60)
  act(s, '加冰', 0)
  const c = s.hands[0]
  assert.deepEqual(c.iceAt, [start, start + 60, start + 120])
  close(meltWater(c, s.time), 90)
  close(slushLife(c, s.time), 22.5)
  assert.equal(volume(c), 440)
  act(s, '加冰', 0)
  assert.equal(c.iceAt.length, 3)
  assert.equal(s.ice.bin, 10)
  act(s, '倒掉', 0)
  assert.equal(s.ledger.wasteIce, 3)
})
test('倒料瞬间锁定口感，搅打读档、跨帧和接回不延寿', () => {
  let s = prepared('slush')
  for (let i = 0; i < 3; i++) act(s, '加冰', 0)
  tick(s, 60)
  const start = s.time
  act(s, '搅拌机', 0)
  const end = start + strokeTime + blendSeconds(s.blender.mix)
  const copy = structuredClone(s)
  tick(copy, 10)
  tick(s, 0.43)
  s = unpackSave(packSave(s))
  for (let i = 0; i < 60; i++) tick(s, 0.1)
  close(copy.blender.mix.slushUntil, end + 22.5)
  close(s.blender.mix.slushUntil, copy.blender.mix.slushUntil)
  act(s, '搅拌机', 0)
  tick(s, 1)
  const c = s.hands[0]
  assert.equal(errorFor(c, c.label, end + 22.49), '')
  assert.match(errorFor(c, c.label, end + 22.51), /化/)
  assert.equal(volume(c), 440)
})
test('旧存档无加冰时间，从首次恢复开始计算，第二次恢复不刷新', () => {
  const s = prepared('slush')
  const c = s.hands[0]
  c.ice = 3
  const at = s.time
  restore(s)
  tick(s, 60)
  restore(s)
  assert.deepEqual(c.iceAt, [at, at, at])
  close(meltWater(c, s.time), 90)
})
test('三层独立冰块的模型体积和融水相加守恒', () => {
  const c = { ice: 3, iceAt: [0, 40, 80] }
  const g = new T.Group()
  const draw = liquidView(g, false, null, null, { visible: false }, null)
  const m = new T.Matrix4()
  for (const now of [80, 120, 160, 200]) {
    draw(c, 0, 0.1, 0.1, now)
    let ice = 0
    for (let i = 0; i < 9; i++) {
      g.children[0].getMatrixAt(i, m)
      close(m.determinant(), solidFraction(c, Math.floor(i / 3), now))
      ice += m.determinant() * 20
    }
    assert.ok(Math.abs(ice + meltWater(c, now) - 180) < 0.0001)
  }
  assert.equal(meltWater(c, cubeLife + 80), 180)
})
test('四格冰斗能补到三份，半融的第一份仍按原入杯时间', () => {
  const s = prepared('slush')
  act(s, '加冰', 0)
  const start = s.time
  act(s, 3, 0)
  tick(s, 60)
  act(s, '冰斗', 0)
  act(s, '加冰', 0)
  act(s, 3, 0)
  assert.deepEqual(s.slots[3].iceAt, [start, start + 60, start + 60])
  close(slushLife(s.slots[3], s.time), 37.5)
  assert.equal(s.hands[0].count, 2)
})
test('融冰提示随杯子移动，久置后不能靠改签或再次加冰恢复', () => {
  const s = bookedShop()
  tick(s, 2)
  for (const id of ['取杯', '标签机', '加瓜', 1, '茶阀']) act(s, id, 0)
  tick(s, 1.875)
  for (const id of ['茶阀', 1, '糖泵']) act(s, id, 0)
  const c = s.hands[0]
  for (let i = 0; i < 3; i++) act(s, '加冰', 0)
  const label = c.label
  delete c.label
  tick(s, 40)
  c.label = label
  assert.match(iceHintForCup(c, s.time), /变小/)
  tick(s, 80)
  act(s, '加冰', 0)
  assert.equal(slushLife(c, s.time), 0)
  assert.equal(guide(s)[0], '倒掉')
  act(s, '搅拌机', 0)
  tick(s, 6)
  assert.equal(guide(s)[0], '冲洗搅拌机')
})
