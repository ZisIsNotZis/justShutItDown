import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { canFinish } from '../../src/staff.js'
import { scaleShift } from '../../tools/scale-shift.mjs'
function setup(h) {
  const s = scaleShift()
  act(s, '大口阀', 0)
  tick(s, 6)
  act(s, '大口阀', 0)
  act(s, '壶座', h)
  return s
}
function pour(s, i, n = 13, h = 0) {
  for (let k = 0; k < n; k++) {
    tick(s, 0.1)
    act(s, '分茶' + i, h)
  }
}
test('阿满越过蓝灯接第二杯，重载后补齐五杯', () => {
  let s = setup(0)
  pour(s, 3, 12)
  pour(s, 4)
  tick(s, 5)
  assert.equal(s.slots[4], null)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(Math.round(s.slots[3].tea), 288)
  assert.equal(guide(s)[0], 3)
  assert.match(guide(s)[1], /12 ml/)
  for (const i of [3, 5, 6, 7]) pour(s, i)
  act(s, '壶座', 0)
  tick(s, 45)
  assert.equal(s.staff.served, 5)
  assert.equal(s.ledger.flows.售茶, 3500)
  assert.equal(s.jug.dock.tea, 0)
})
test('右手倒茶时跟随倾倒目标，副手接杯也让开蓝灯，关秤恢复容差', () => {
  const s = setup(1)
  pour(s, 4, 12, 1)
  assert.equal(guide(s, undefined, [null, 3])[0], 3)
  assert.match(guide(s)[1], /按住 E/)
  pour(s, 3, 13, 1)
  tick(s, 12)
  const c = s.slots[4],
    o = s.book.queue[0]
  assert.equal(Math.round(c.tea), 288)
  assert.equal(canFinish(s, c, o), false)
  act(s, '壶座', 1)
  act(s, '读签秤', 0)
  assert.equal(canFinish(s, c, o), true)
  tick(s, 15)
  assert.equal(s.staff.served, 2)
})
test('手动大口阀满壶前给出预警，自动阀不用抢关', () => {
  const s = scaleShift()
  assert.equal(guide(s)[0], '大口阀')
  act(s, '大口阀', 0)
  tick(s, 5.5)
  assert.match(guide(s)[1], /准备关阀/)
  s.auto = true
  assert.match(guide(s)[1], /自停/)
  tick(s, 0.5)
  assert.equal(guide(s)[0], '壶座')
})
