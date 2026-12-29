import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
import { cup, splashAmount } from '../../src/prep.js'
import { volume } from '../../src/drinks.js'
import { residue, tasks } from '../../src/hygiene.js'
import { closingGuide } from '../../src/closing-guide.js'
const melon = (tea) => ({ ...cup(), fruit: true, tea, until: 300 })
test('先捣再装满无损，超过棒头余量才洒，拒绝封杯操作', () => {
  const s = fresh()
  for (const tea of [350, 350.00000001, 350.75, 400]) {
    const c = (s.hands[0] = melon(tea))
    const before = volume(c),
      loss = splashAmount(c)
    act(s, '暴锤', 0)
    assert.equal(volume(c) + loss, before)
    assert.equal(splashAmount(c), 0)
    act(s, '暴锤', 0)
    assert.equal(volume(c) + loss, before)
  }
  assert.equal(s.ledger.spilled, 50.75)
  s.hands[0] = { ...melon(400), lid: true }
  act(s, '暴锤', 0)
  assert.equal(s.hands[0].tea, 400)
  assert.equal(residue(s, '暴锤'), 50.75)
})
test('满杯西瓜奶茶溅液按茶奶分摊，实际垫位读档后仍需擦，日结不重复记损耗', () => {
  let s = fresh()
  s.slots[7] = { ...melon(190), milk: 130, ice: true, sugar: 2 }
  act(s, '捣棒', 0)
  assert.match(act(s, 7, 0), /溅出 50/)
  assert.equal(s.ledger.wasteMilk, 20)
  assert.deepEqual(s.ledger.milkLoss, { splash: 20 })
  assert.equal(s.ledger.spilled, 30)
  assert.equal(volume(s.slots[7]), 450)
  act(s, '清洗站', 0)
  tick(s, 4)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(residue(s, 7), 50)
  assert.equal(residue(s, 6), 0)
  assert.equal(s.spill, 0)
  act(s, '打烊', 0)
  assert.notEqual(s.phase, 'closed')
  assert.ok(tasks(s).includes('擦掉捣瓜溅液'))
  act(s, '抹布', 1)
  assert.equal(closingGuide(s)[0], 7)
  act(s, 6, 1)
  assert.equal(residue(s, 7), 50)
  act(s, 7, 1)
  assert.equal(residue(s, 7), 0)
  act(s, '暴锤', 1)
  act(s, '抹布', 1)
  assert.equal(closingGuide(s)[0], '清洗站')
  act(s, '清洗站', 1)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', JSON.stringify(tasks(s)))
  assert.equal(s.history[0].splashed, 50)
  assert.equal(s.history[0].spilled, 30)
  assert.equal(s.history[0].wasteMilk, 20)
})
test('同一垫位的溅液、落珠和茶阀积水分开擦，抹布满了留在原处', () => {
  const s = fresh()
  s.clean.pearls = { 1: 1 }
  s.spill = 100
  act(s, '捣棒', 0)
  for (let i = 0; i < 4; i++) {
    s.slots[1] = melon(400)
    act(s, 1, 0)
  }
  act(s, '抹布', 1)
  s.clean.cloth = 11
  act(s, 1, 1)
  assert.equal(residue(s, 1), 50)
  assert.match(act(s, 1, 1), /湿透/)
  act(s, '清洗站', 1)
  act(s, 1, 1)
  assert.equal(residue(s, 1), 1)
  act(s, 1, 1)
  assert.equal(residue(s, 1), 100)
  act(s, 1, 1)
  assert.equal(residue(s, 1), 0)
})

import * as T from 'three'
import { splashView } from '../../src/cleaning-view.js'
test('同垫再溅，旧渍仍留在台上，新液滴单独起落', () => {
  const s = fresh(),
    g = new T.Group()
  const draw = splashView(g)
  const drops = g.children[0]
  act(s, '捣棒', 0)
  for (let i = 0; i < 2; i++) {
    s.slots[0] = melon(400)
    act(s, 0, 0)
    tick(s, 0.14)
    draw(s)
    assert.equal(drops.count, (i + 1) * 12)
    tick(s, 0.7)
  }
  const m = new T.Matrix4()
  drops.getMatrixAt(0, m)
  assert.ok(m.elements[13] < 1)
  drops.getMatrixAt(12, m)
  assert.ok(m.elements[13] > 1.2)
  draw(s)
  assert.equal(drops.count, 12)
})
