import { guide } from '../../src/guide.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
function setup() {
  const s = fresh()
  s.tea = 900
  s.teaDate = 120
  s.slots[1] = cup()
  s.money = 55
  return s
}
test('甲开大，乙收小，读档后甲关阀，再开恢复全流量', () => {
  let s = room(setup())
  command(s, 0, { id: '茶阀', h: 1 })
  tick(s, 2)
  command(s, 1, { id: '小流量', h: 0 })
  tick(s, 0.5)
  s = room(JSON.parse(JSON.stringify(s)))
  tick(s, 2)
  assert.equal(s.slots[1].tea, 220)
  command(s, 0, { id: '茶阀', h: 0 })
  tick(s, 1)
  assert.equal(s.tea, 680)
  act(s, '茶阀', 0)
  tick(s, 1)
  assert.equal(s.slots[1].tea, 300)
})
test('小流量溢出和抽杯后空放都记账，茶底到期自动复位', () => {
  const s = restore(setup())
  s.slots[1].tea = 490
  s.teaDate = 2
  act(s, '小流量', 0)
  tick(s, 1)
  assert.equal(s.slots[1].tea, 500)
  act(s, 1, 1)
  tick(s, 3)
  assert.equal(s.tea, 852)
  assert.equal(s.spill, 38)
  assert.equal(s.ledger.spilled, 38)
  assert.ok(!s.open && !s.trickle)
})
test('收小后再次按修饰键也能关阀，定量阀不继承小流量', () => {
  const s = setup()
  act(s, '小流量', 0)
  assert.match(act(s, '定量阀', 0), /先关/)
  assert.equal(s.money, 55)
  act(s, '小流量', 0)
  assert.ok(!s.open && !s.trickle)
  act(s, '定量阀', 0)
  act(s, '小流量', 0)
  tick(s, 4)
  assert.equal(s.slots[1].tea, 300)
  assert.ok(!s.open)
})

test('全开和收小都留八分之一秒关阀，杯内有奶不再按纯茶刻度提示', () => {
  for (const fine of [true, false]) {
    const s = setup()
    const c = s.slots[1]
    c.label = { drink: 'latte' }
    act(s, '茶阀', 0)
    tick(s, 2.5)
    if (fine) act(s, '小流量', 0)
    assert.match(guide(s)[1], /200 往上一格/)
    c.milk = 130
    assert.doesNotMatch(guide(s)[1], /往上一格/)
    c.milk = 0
    tick(s, 20 / (fine ? 24 : 80) - 0.135)
    assert.match(guide(s)[1], /盯住/)
    tick(s, 0.01)
    assert.match(guide(s)[1], /关水/)
    tick(s, 0.125)
    act(s, '茶阀', 0)
    assert.ok(Math.abs(c.tea - 220) < 1e-6)
    assert.ok(Math.abs(s.tea - 680) < 1e-6)
  }
})
