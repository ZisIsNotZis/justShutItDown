import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore, act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { tasks } from '../../src/hygiene.js'
import { pose, home } from '../../src/press.js'
function setup() {
  const s = fresh()
  s.money = 90
  act(s, '五杯锤', 0)
  for (let i = 3; i < 8; i++) s.slots[i] = { ...cup(), fruit: true, until: 200 }
  act(s, '五杯锤', 0)
  return s
}
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
test('五杯锤扣款一次，空跑不污染，回位不挡打烊，次日不用再买', () => {
  const t = fresh()
  act(t, '五杯锤', 1)
  assert.equal(t.press, null)
  const s = setup()
  s.slots.fill(null)
  assert.equal(s.money, 2)
  assert.equal(s.ledger.flows.设备, -8800)
  tick(s, 3)
  assert.equal(s.press.dirtyUntil, null)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.equal(s.press.stage, 'idle')
})
test('二十锤时间线对大步长、短帧与中途多次重载一致', () => {
  const s = setup()
  let t = setup()
  tick(s, 10)
  for (let i = 0; i < 200; i++) {
    tick(t, 0.05)
    if (i % 13 === 0) t = reload(t)
    const [x, d] = pose(t)
    assert.ok(x >= home - 1e-6 && x <= -0.76 + 1e-6 && d >= 0 && d <= 1.00001)
  }
  assert.deepEqual(t.press, s.press)
  assert.equal(t.press.count, 20)
  assert.deepEqual(t.slots, s.slots)
  assert.equal(t.clean.rod, false)
  assert.ok(tasks(t).includes('洗锤头'))
  act(t, '洗锤头', 0)
  tick(t, 1)
  assert.equal(t.press.stage, 'wash')
  t = reload(t)
  tick(t, 2.1)
  assert.equal(t.press.dirtyUntil, null)
})
test('只锁下压杯，未到的格子可以提前取走，混排只补缺的锤数', () => {
  const s = setup()
  s.slots[3].hits = 2
  s.slots[4].lid = true
  s.slots[5].tea = 20
  s.slots[6].tainted = true
  tick(s, 0.31)
  assert.match(act(s, 3, 0), /抬起/)
  act(s, 7, 0)
  assert.ok(s.hands[0].fruit)
  tick(s, 8)
  assert.equal(s.press.count, 2)
  assert.equal(s.slots[3].hits, 4)
  assert.equal(s.slots[7], null)
})
test('停机可恢复，来不及捣完的瓜停止加工，残留到期后必须洗', () => {
  const s = setup()
  tick(s, 0.6)
  act(s, '五杯锤', 0)
  tick(s, 1)
  assert.equal(s.press.stage, 'idle')
  assert.equal(s.press.count, 1)
  s.slots[3].until = s.time + 0.5
  act(s, '五杯锤', 0)
  tick(s, 250)
  assert.equal(s.slots[3].hits, 2)
  assert.match(act(s, '五杯锤', 0), /洗锤头/)
  assert.equal(s.press.stage, 'idle')
})
test('锤头接触短批次后跨杯停机，清洗前不能碰下一杯，长帧与读档结果相同', () => {
  for (const split of [false, true]) {
    let s = setup()
    s.slots[3].until = 1.8
    if (split) {
      tick(s, 1.5)
      s = reload(s)
    }
    tick(s, split ? 3.5 : 5)
    assert.equal(s.slots[3].hits, 4)
    assert.equal(s.slots[4].hits, 0)
    assert.equal(s.press.dirtyUntil, 1.8)
    assert.match(act(s, '五杯锤', 0), /残留到期/)
    act(s, '洗锤头', 0)
    tick(s, 3)
    act(s, '五杯锤', 0)
    tick(s, 3)
    assert.equal(s.slots[4].hits, 4)
    assert.equal(s.press.dirtyUntil, 200)
  }
})
