import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, tick, act, restore } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { room, command } from '../../src/coop.js'
import { settings } from '../../src/jug-meter.js'
function ml(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-7, actual + ' vs ' + expected)
}
function setup() {
  const s = fresh()
  s.tea = 3000
  s.money = 100
  s.teaDate = 300
  act(s, '大口阀', 0)
  act(s, '定量壶嘴', 0)
  act(s, '大口阀', 0)
  tick(s, 6)
  act(s, '大口阀', 0)
  for (let i = 3; i < 8; i++)
    s.slots[i] = { ...cup(), fruit: true, hits: 4, until: 200 }
  return s
}
function pour(s, i, n, h = 0, fine = false) {
  for (let j = 0; j < n; j++) {
    tick(s, 0.1)
    act(s, (fine ? '细倒' : '分茶') + i, h)
  }
}
test('一壶倒五杯，每杯多按不同时间，复位不从壶外取茶', () => {
  let s = setup()
  assert.equal(s.money, 30)
  act(s, '壶座', 0)
  for (let i = 3; i < 8; i++) {
    if (i !== 3) act(s, i, 0)
    pour(s, i, 5)
    s = restore(JSON.parse(JSON.stringify(s)))
    pour(s, i, i * 5)
    ml(s.slots[i].tea, 300)
    assert.equal(s.slots[i].until, 200)
    ml(s.hands[0].doseLeft, 0)
    assert.equal(s.jug.clicks, i - 2)
  }
  ml(s.hands[0].tea, 0)
  assert.equal(s.tea, 1500)
  act(s, '清洗站', 0)
  tick(s, 3)
  ml(s.jug.sink.doseLeft, 300)
  assert.equal(s.ledger.wasteTea, 0)
})
test('壶嘴只认流出量，杯已满或换手仍保留本份，换杯不会重开', () => {
  const s = room(setup())
  s.slots[5].tea = 360
  act(s, '壶座', 0)
  pour(s, 5, 3)
  ml(s.slots[5].tea, 400)
  ml(s.hands[0].doseLeft, 260)
  assert.match(act(s, 6, 0), /还剩/)
  act(s, '壶座', 0)
  command(s, 1, { id: '壶座', h: 1 })
  for (let i = 0; i < 50; i++) {
    tick(s, 0.1)
    command(s, 1, { id: '细倒6', h: 1 })
  }
  ml(s.slots[6].tea, 260)
  ml(s.partner.hands[1].tea, 1200)
  ml(s.partner.hands[1].doseLeft, 0)
  assert.equal(s.jug.clicks, 1)
})
test('先关阀再调档，壶不在座不能改，档位循环可退回自由倒', () => {
  const s = setup()
  act(s, '壶座', 0)
  assert.match(act(s, '定量壶嘴', 1), /放回/)
  act(s, '壶座', 0)
  for (const n of settings.slice(1)) {
    act(s, '定量壶嘴', 0)
    assert.equal(s.jug.setting, n)
    assert.equal(s.jug.dock.doseLeft, n || undefined)
  }
  act(s, '壶座', 0)
  pour(s, 3, 15)
  ml(s.slots[3].tea, 360)
  act(s, '壶座', 0)
  act(s, '大口阀', 0)
  assert.match(act(s, '定量壶嘴', 1), /先关/)
  act(s, '大口阀', 0)
  act(s, '定量壶嘴', 1)
  assert.equal(s.jug.setting, 380)
  assert.equal(s.money, 30)
})
test('中途缺茶，放回补壶只续原份，不重置期限', () => {
  const s = setup()
  s.jug.dock.tea = 42
  act(s, '壶座', 0)
  pour(s, 3, 5)
  ml(s.hands[0].doseLeft, 258)
  act(s, '壶座', 0)
  s.teaDate = 500
  act(s, '大口阀', 0)
  tick(s, 2)
  act(s, '大口阀', 0)
  act(s, '壶座', 1)
  pour(s, 3, 20, 1)
  ml(s.hands[1].tea, 242)
  assert.equal(s.hands[1].until, 300)
  ml(s.slots[3].tea, 300)
})

test('同一排五杯，固定接触时长对照自由倒、定量和提前移杯', () => {
  function row(free, frames) {
    const s = setup()
    if (free) act(s, '定量壶嘴', 1)
    act(s, '壶座', 0)
    for (let j = 0; j < 5; j++) {
      if (j) act(s, j + 3, 0)
      pour(s, j + 3, frames[j])
    }
    const amounts = s.slots.slice(3, 8).map((x) => Math.round(x.tea))
    ml(amounts.reduce((a, b) => a + b, 0) + s.hands[0].tea, 1500)
    return amounts
  }
  const exact = [13, 13, 13, 13, 13]
  const late = [14, 15, 13, 16, 14]
  const early = [10, 15, 13, 16, 14]
  for (const frames of [exact, late, early])
    console.log(frames.join('/'), row(true, frames), row(false, frames))
  assert.deepEqual(row(true, late), [336, 360, 312, 384, 108])
  assert.deepEqual(row(false, late), [300, 300, 300, 300, 300])
  assert.deepEqual(row(false, early), [240, 60, 300, 300, 300])
})

test('每一档按实际流量截止，空壶与提前量不足不得凭空补料', () => {
  for (const [i, n] of settings.entries()) {
    if (!n) continue
    const s = setup()
    for (let j = 0; j < i; j++) act(s, '定量壶嘴', 0)
    act(s, '壶座', 1)
    s.slots[3] = cup()
    pour(s, 3, 70, 1, true)
    ml(s.slots[3].tea, n)
    ml(s.hands[1].tea, 1500 - n)
    assert.equal(s.hands[1].doseLeft, 0)
    assert.equal(s.jug.clicks, 1)
  }
})
test('停流后看的是当前杯茶底，壶先空时提示补足本份', () => {
  const s = setup()
  act(s, '壶座', 0)
  pour(s, 3, 10)
  pour(s, 4, 3)
  assert.match(act(s, '分茶4', 0), /当前杯茶底 60 ml/)
  assert.match(act(s, '分茶3', 0), /当前杯茶底 240 ml/)
  act(s, 5, 0)
  s.hands[0].tea = 100
  pour(s, 5, 5)
  assert.match(act(s, '分茶5', 0), /补茶.*还差 200 ml/)
})
