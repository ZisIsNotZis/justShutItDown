import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openingShop, fresh, act, tick } from '../../src/shop.js'
import { packSave, unpackSave } from '../../src/saves.js'
import { visitorAt } from '../../src/visitors.js'

test('四次开场机会不变，新店的客流跨存档、帧长一致', () => {
  const s = openingShop(0),
    legacy = fresh()
  for (let n = 0; n < 4; n++)
    assert.deepEqual(visitorAt(s, n), visitorAt(legacy, n))
  act(s, '接单开关', 0)
  tick(s, 129)
  const copy = unpackSave(packSave(s))
  assert.equal(copy.book.seed, 0)
  tick(s, 600)
  for (let i = 0; i < 600; i++) tick(copy, 1)
  assert.deepEqual(copy.book, s.book)
  assert.deepEqual(copy.ledger, s.ledger)
})
test('西瓜雪线不再绑定小周，每轮配送和设计公司各有一次独立机会', () => {
  const s = openingShop(0)
  const people = new Set(),
    budgets = new Set()
  for (let i = 4; i < 1204; i += 12) {
    const block = Array.from({ length: 12 }, (_, j) => visitorAt(s, i + j))
    assert.equal(block.filter((v) => v.rider).length, 1)
    assert.equal(block.filter((v) => v.design).length, 1)
    assert.ok(!block.some((v) => v.design && v.rider))
    for (const v of block)
      if (v.drink === 'sunset' && !v.design && !v.rider) {
        people.add(v.person)
        budgets.add(v.budget)
      }
  }
  assert.equal(people.size, 4)
  assert.equal(budgets.size, 3)
})
test('放学和天气改变客群和冰量，保持同一批次的饮品与路人预算', () => {
  const s = openingShop(32)
  let students = 0,
    ice = 0
  for (let n = 4; n < 504; n++) {
    s.day = 4
    s.time = 900
    const rain = visitorAt(s, n)
    s.day = 3
    s.time = 1110
    const hot = visitorAt(s, n)
    assert.equal(rain.drink, hot.drink)
    assert.equal(rain.budget, hot.budget)
    students += (hot.person === 1) - (rain.person === 1)
    ice += hot.ice - rain.ice
  }
  assert.ok(students > 0 && ice > 0)
})
