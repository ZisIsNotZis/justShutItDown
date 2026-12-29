import { heatWater } from '../../src/simulate-prep.js'
import { prepareFive } from '../../src/simulate-prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore, act, tick } from '../../src/shop.js'
import { pads } from '../../src/prep.js'
test('三杯位旧档扩展，半摞杯与余瓜归还，重复扫过不多扣', () => {
  let s = fresh()
  s.slots.length = 3
  restore(s)
  assert.equal(s.slots.length, pads.length)
  prepareFive(s)
  act(s, '五连杯', 0)
  act(s, '瓜盆', 1)
  for (let i = 0; i < 3; i++) {
    act(s, 4, 0)
    act(s, 4, 1)
  }
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(s.hands[0].count, 4)
  assert.equal(s.hands[1].count, 4)
  act(s, '五连杯', 0)
  act(s, '瓜盆', 1)
  assert.equal(s.money, 24.7)
  assert.equal(s.melon, 4)
  assert.ok(s.slots[4].fruit)
})
test('工具不能当杯封口或交付，单根捣棒不可复制', () => {
  const s = fresh()
  act(s, '捣棒', 0)
  act(s, '捣棒', 1)
  assert.equal(s.hands[1], null)
  act(s, '封杯', 0)
  act(s, '出餐', 0)
  act(s, '倒掉', 0)
  assert.deepEqual(s.hands[0], { tool: '捣棒', count: 1 })
  assert.equal(s.served, 0)
})
test('五杯团单从备料到交付，全程走工位动作且库存守恒', () => {
  const s = fresh()
  s.book.visits = 3
  // Carry the invitation into tomorrow without accepting and abandoning it.
  act(s, '打烊', 0)
  act(s, '次日', 0)
  act(s, '制冰机', 0)
  act(s, '加冰', 0)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].qty, 5)
  act(s, '接单开关', 0)
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  prepareFive(s)
  act(s, '五连杯', 0)
  act(s, '瓜盆', 1)
  for (let i = 3; i < 8; i++) {
    act(s, i, 0)
    act(s, i, 1)
  }
  act(s, '瓜盆', 1)
  act(s, '捣棒', 0)
  for (let i = 3; i < 8; i++)
    for (let j = 0; j < 4; j++) {
      act(s, i, 0)
      tick(s, 0.24)
    }
  act(s, '捣棒', 0)
  tick(s, 4)
  act(s, '泡茶', 0)
  act(s, '标签机', 0)
  for (let i = 3; i < 8; i++) act(s, i, 0)
  for (let i = 3; i < 8; i++) {
    act(s, i, 0)
    act(s, 1, 0)
    act(s, '茶阀', 0)
    tick(s, 3.75)
    act(s, '茶阀', 0)
    act(s, 1, 1)
    act(s, '加冰', 1)
    act(s, '封杯', 1)
    act(s, '出餐', 1)
  }
  assert.equal(s.melon, 0)
  assert.equal(s.tea, 1500)
  assert.equal(s.spill, 0)
  assert.equal(s.served, 5)
  assert.equal(s.money, 47.5)
  assert.equal(s.book.contracts, 1)
  assert.ok(s.slots.every((x) => !x))
})
test('捣棒落点只随成功捣瓜写入，空杯、封盖与干结不触发', () => {
  const s = fresh()
  act(s, '捣棒', 0)
  act(s, '取杯', 1)
  act(s, 1, 1)
  act(s, 1, 0)
  assert.equal(s.hands[0].stroke, undefined)
  s.slots[1].fruit = true
  act(s, 1, 0)
  const hit = { id: 1, time: s.time, day: s.day }
  assert.deepEqual(s.hands[0].stroke, hit)
  tick(s, 0.2)
  s.slots[1].lid = true
  act(s, 1, 0)
  s.slots[1].lid = false
  s.clean.rodUntil = s.time
  act(s, 1, 0)
  assert.deepEqual(s.hands[0].stroke, hit)
  assert.equal(s.slots[1].hits, 1)
  act(s, '捣棒', 0)
  act(s, '捣棒', 1)
  assert.equal(s.hands[1].stroke, undefined)
})
