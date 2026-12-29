import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, tick, act, restore } from '../../src/shop.js'
import { brewEvents } from '../../src/brew-audio.js'
import { basketLamp } from '../../src/brew-view.js'
import { basketAlert } from '../../src/brew.js'
import { heatWater } from '../../src/simulate-prep.js'

function start(auto = false) {
  const s = fresh()
  s.money = 200
  heatWater(s)
  act(s, '备茶桶', 0)
  if (auto) act(s, '自动提篮', 0)
  for (const id of ['小茶包', '泡茶', '小茶包', '备茶桶']) act(s, id, 0)
  return s
}
test('双桶同秒到点，自动提篮只响一次，备桶到八秒才提醒', () => {
  const s = start(true),
    a = brewEvents(),
    b = brewEvents()
  a(s, s)
  b(s, s.reserve)
  tick(s, 8)
  assert.equal(a(s, s), 'lifted')
  assert.equal(b(s, s.reserve), 'ready')
  tick(s, 31.99)
  assert.equal(b(s, s.reserve), undefined)
  assert.equal(basketAlert(s), '')
  tick(s, 0.01)
  assert.equal(b(s, s.reserve), 'urgent')
  assert.equal(a(s, s), undefined)
  assert.equal(basketAlert(s), '备桶 8 秒')
  assert.notEqual(
    basketLamp(s.reserve, s.time),
    basketLamp(s.reserve, s.time + 0.5),
  )
  for (let i = 0; i < 159; i++) {
    tick(s, 0.05)
    assert.equal(b(s, s.reserve), undefined)
  }
  act(s, '备茶桶', 0)
  assert.equal(basketAlert(s), '')
  assert.equal(s.reserve.tea, 1000)
})
test('双桶分开消警，恢复后只提示仍能挽救的一桶，跨日可在相同时刻再次提醒', () => {
  let s = start()
  tick(s, 40)
  const read = brewEvents()
  assert.equal(basketAlert(s), '主桶 8 秒 · 备桶 8 秒')
  act(s, '泡茶', 0)
  assert.equal(basketAlert(s), '备桶 8 秒')
  s = restore(structuredClone(s))
  assert.equal(read(s, s.reserve), 'urgent')
  assert.equal(read(s, s.reserve), undefined)
  s.day++
  assert.equal(read(s, s.reserve), 'urgent')
  tick(s, 8)
  assert.equal(brewEvents()(s, s.reserve), undefined)
  assert.equal(basketLamp(s.reserve, s.time), 0xff1700)
  assert.equal(basketAlert(s), '')
})
test('跨过整段浸泡或过冲至泡苦时不补响到点声，备桶下放只响一次', () => {
  const s = start(),
    a = brewEvents(),
    b = brewEvents()
  a(s, s)
  b(s, s.reserve)
  tick(s, 42)
  assert.equal(a(s, s), 'urgent')
  tick(s, 6)
  assert.equal(b(s, s.reserve), undefined)
  const t = fresh()
  t.money = 100
  heatWater(t)
  for (const id of ['备茶桶', '小茶包', '备茶桶']) act(t, id, 0)
  tick(t, 9)
  act(t, '备茶桶', 0)
  act(t, '备茶下放', 0)
  assert.ok(t.reserve.flow)
  b(t, t.reserve)
  tick(t, 2)
  assert.equal(b(t, t.reserve), 'arrived')
  assert.equal(b(t, t.reserve), undefined)
})

import { redEvents } from '../../src/brew-audio.js'

test('红壶七秒提篮窗，读档只响当前提醒，漏帧或同事提篮后不补报', () => {
  const s = fresh()
  const bell = redEvents()
  act(s, '烧水机', 0)
  tick(s, 3)
  act(s, '红茶包', 0)
  act(s, '泡红茶', 0)
  assert.equal(bell(s), undefined)
  tick(s, 12)
  assert.equal(bell(s), 'ready')
  assert.equal(bell(s), undefined)
  tick(s, 3.99)
  assert.equal(bell(s), undefined)
  tick(s, 0.02)
  assert.equal(bell(s), 'urgent')
  const resumed = restore(structuredClone(s))
  assert.equal(bell(resumed), undefined)
  assert.equal(redEvents()(resumed), 'urgent')
  act(s, '泡红茶', 1)
  assert.equal(redEvents()(s), undefined)
  tick(resumed, 3)
  assert.equal(redEvents()(resumed), undefined)
  resumed.day++
  resumed.time = resumed.blackPot.ready
  assert.equal(bell(resumed), 'ready')
})
