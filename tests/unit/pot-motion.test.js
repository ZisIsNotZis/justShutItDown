import assert from 'node:assert/strict'
import test from 'node:test'
import { room, command } from '../../src/coop.js'
import { act, tick, restore } from '../../src/shop.js'
import { potMotion, beadPose, beadsPerScoop } from '../../src/pot-motion.js'
import { heatWater } from '../../src/simulate-prep.js'

test('搅拌共用一把勺，抢点不换手，读档后沿原方向继续到第三下', () => {
  const s = room()
  heatWater(s, 2)
  act(s, '珍珠锅', 0)
  const stir = (seat, h) => command(s, seat, { id: '珍珠锅', h })
  stir(1, 1)
  tick(s, 0.09)
  const before = potMotion(s)
  assert.ok(before.grip)
  stir(0, 0)
  assert.deepEqual(s.kitchen.pot.stroke, { seat: 1, hand: 1 })
  assert.deepEqual(potMotion(restore(JSON.parse(JSON.stringify(s)))), before)
  tick(s, 0.16)
  const angle = potMotion(s).angle
  stir(0, 0)
  assert.equal(potMotion(s).angle, angle)
  assert.deepEqual(s.kitchen.pot.stroke, { seat: 0, hand: 0 })
  tick(s, 0.3)
  stir(1, 0)
  tick(s, 0.3)
  stir(0, 1)
  assert.equal(s.kitchen.pot.stirs, 3)
  assert.equal(potMotion(s).grip, false)
  tick(s, 18)
  stir(1, 0)
  tick(s, 1.85)
  stir(0, 0)
  tick(s, 0.25)
  stir(1, 1)
  tick(s, 0.13)
  assert.equal(s.kitchen.pot.stage, 'ready')
  assert.ok(potMotion(s).folds > 1 && potMotion(s).folds < 2)
  assert.deepEqual(s.kitchen.pot.stroke, { seat: 1, hand: 1 })
  tick(s, 0.2)
  assert.equal(potMotion(s).folds, 2)
})
test('锅里每勺对应十五颗代理珠，旋转和挂篮时都不穿出内沿', () => {
  for (const stage of ['boiling', 'clumped', 'straining', 'coating', 'ready']) {
    const pot = {
      stage,
      end: 12,
      left: 6,
      stirs: 2,
      last: 0,
      folds: 1,
      foldAt: 0,
    }
    for (let t = 0; t < 0.3; t += 0.01) {
      const m = potMotion({ kitchen: { pot }, time: t })
      for (let i = 0; i < 6 * beadsPerScoop; i++) {
        const q = beadPose(i, pot, m, t, stage === 'straining' ? 0.17 : 0, {})
        assert.ok(Math.hypot(q.x, q.z) + 0.019 < 0.229)
        assert.ok(Number.isFinite(q.y))
      }
    }
  }
})
