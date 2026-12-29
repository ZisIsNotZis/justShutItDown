import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { career } from '../../tools/sim/simulate-career.mjs'
import { guide } from '../../src/guide.js'
function ready() {
  const { s } = career({ shifts: 4 })
  for (const id of ['接单开关', '接单开关', '烧水机']) act(s, id, 0)
  tick(s, 1)
  s.tea = 3000
  s.teaDate = 240
  s.melon = 5
  s.fruitDates = Array(5).fill(240)
  act(s, '取杯', 0)
  return s
}
function doStep(s, id, h) {
  const [place, line] = guide(s)
  assert.equal(place, id, line)
  assert.equal(line.includes('右键'), h === 1, line)
  act(s, id, h)
}
function bases() {
  const s = ready()
  doStep(s, '取杯', 1)
  for (const id of ['标签机', '加瓜']) for (const h of [0, 1]) doStep(s, id, h)
  for (let i = 0; i < 4; i++) doStep(s, '暴锤', 0)
  return s
}
test('双手各拿一杯，洗棒后取回第二杯，读档保留杯签和工序', () => {
  let s = bases()
  s.clean.rodUntil = s.time
  doStep(s, 1, 1)
  doStep(s, '捣棒', 1)
  doStep(s, '清洗站', 1)
  assert.match(guide(s)[1], /等洗棒/)
  tick(s, 5)
  doStep(s, 1, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(
    s.hands.map((c) => c.label.n),
    [1, 2],
  )
  for (let i = 0; i < 4; i++) doStep(s, '暴锤', 1)
  doStep(s, 1, 0)
  doStep(s, '茶阀', 0)
  assert.match(guide(s)[1], /盯住/)
})
test('茶量不足、捣棒将干或只有一张签不抢第二杯，定量阀允许主动拿两杯', () => {
  for (const props of [
    { tea: 500 },
    { teaDate: 10 },
    { melon: 1 },
    { auto: true },
  ]) {
    const s = Object.assign(ready(), props)
    assert.notEqual(guide(s)[0], '取杯')
  }
  const s = ready()
  s.clean.rod = true
  s.clean.rodUntil = 10
  assert.notEqual(guide(s)[0], '取杯')
  s.clean.rod = false
  s.printer.roll.slice(1).forEach((l) => (l.at += 5))
  assert.notEqual(guide(s)[0], '取杯')
  tick(s, 6)
  s.auto = true
  act(s, '取杯', 1)
  doStep(s, '标签机', 0)
  doStep(s, '标签机', 1)
})

test('装了洗棒座，右手暂放二号杯后在台下启动，洗棒中续档仍能接着捣', () => {
  let s = bases()
  s.money = 100
  s.clean.rodUntil = s.time
  doStep(s, 1, 1)
  act(s, '装洗棒座', 1)
  doStep(s, '原位洗棒', 1)
  tick(s, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.match(guide(s)[1], /等洗棒/)
  tick(s, 1.4)
  doStep(s, 1, 1)
  assert.deepEqual(
    s.hands.map((c) => c.label.n),
    [1, 2],
  )
  for (let i = 0; i < 4; i++) doStep(s, '暴锤', 1)
  doStep(s, 1, 0)
  doStep(s, '茶阀', 0)
})
