import { heatWater } from '../../src/simulate-prep.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick } from '../../src/shop.js'
test('流出量等于杯中和台面增量，关阀停止', () => {
  const s = fresh()
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 8)
  act(s, '泡茶', 0)
  act(s, '茶阀', 0)
  tick(s, 1)
  act(s, '取杯', 1)
  act(s, 1, 1)
  tick(s, 7)
  assert.equal(s.spill, 140)
  assert.equal(s.slots[1].tea + s.tea + s.spill, 3000)
  act(s, '茶阀', 1)
  tick(s, 5)
  assert.equal(s.tea, 2360)
})
test('定量阀自动截止，另一只手不会替换台上的杯子', () => {
  const s = { ...fresh(), money: 55, tea: 500 }
  act(s, '定量阀', 0)
  act(s, '取杯', 0)
  act(s, '取杯', 1)
  const cup = s.hands[1]
  act(s, 1, 1)
  act(s, 1, 0)
  act(s, '茶阀', 0)
  tick(s, 6)
  assert.equal(s.slots[1], cup)
  assert.equal(cup.tea, 300)
  assert.equal(s.tea, 200)
  assert.equal(s.open, false)
})
test('只剩不足一杯的茶时可弃尾重泡，足量不误倒', () => {
  const s = { ...fresh(), tea: 270 }
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  assert.equal(s.tea, 270)
  s.tea = 140
  act(s, '泡茶', 0)
  assert.equal(s.tea, 0)
  tick(s, 8)
  act(s, '泡茶', 0)
  assert.equal(s.tea, 3000)
})
