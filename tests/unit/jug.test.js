import { guide } from '../../src/guide.js'
import { prepareFive } from '../../src/simulate-prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { closingGuide } from '../../src/closing-guide.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function start(s = fresh()) {
  s.tea = 3000
  s.teaDate = 100
  act(s, '大口阀', 0)
  act(s, '大口阀', 0)
  return s
}
test('大口阀流量与溢出守恒，没关阀不能端壶或开小阀，重载保留', () => {
  const s = start()
  assert.equal(s.money, 2)
  assert.match(act(s, '茶阀', 0), /大口阀/)
  assert.match(act(s, '壶座', 0), /关/)
  assert.equal(closingGuide(s)[0], '大口阀')
  tick(s, 4)
  const r = reload(s)
  tick(r, 3)
  assert.equal(r.jug.dock.tea, 1500)
  assert.equal(r.spill, 0)
  assert.equal(r.clean.jugSpill, 250)
  assert.equal(r.ledger.spilled, 250)
  assert.equal(r.tea, 1250)
  act(r, '大口阀', 1)
  act(r, '壶座', 1)
  assert.equal(r.hands[1].until, 100)
  assert.match(act(r, '大口阀', 0), /已取走/)
  assert.equal(r.jug.running, false)
  act(r, '抹布', 0)
  act(r, '茶阀', 0)
  assert.equal(r.clean.jugSpill, 250)
  act(r, '壶座', 0)
  assert.equal(r.clean.jugSpill, 100)
  act(r, '大口阀', 0)
  assert.equal(r.clean.jugSpill, 0)
})
test('定量满壶自停，跨席接力手倒五杯，空壶仍需冲洗', () => {
  let s = start(room())
  s.auto = true
  tick(s, 9)
  assert.equal(s.tea, 1500)
  assert.equal(s.spill, 0)
  assert.equal(s.jug.running, false)
  act(s, '壶座', 0)
  for (let i = 3; i < 8; i++) {
    const seat = i >= 5 ? 1 : 0
    if (i === 5) {
      act(s, '壶座', 0)
      s = room(reload(s))
      command(s, 1, { id: '壶座', h: 0 })
      assert.ok(Math.abs(s.partner.hands[0].tea - 900) < 1e-7)
    }
    s.positions[seat].x = -1.4
    s.slots[i] = { ...cup(), fruit: true, until: 120 }
    for (let j = 0; j < 13; j++) {
      tick(s, j === 12 ? 0.05 : 0.1)
      command(s, seat, { id: '分茶' + i, h: 0 })
    }
    assert.ok(Math.abs(s.slots[i].tea - 300) < 1e-7)
    assert.equal(s.slots[i].until, 100)
  }
  assert.equal(s.partner.hands[0].tea, 0)
  command(s, 1, { id: '壶座', h: 0 })
  assert.match(act(s, '打烊', 0), /分茶壶送洗/)
  assert.equal(closingGuide(s)[0], '壶座')
  act(s, '壶座', 0)
  act(s, '清洗站', 0)
  s = reload(s)
  assert.match(act(s, '打烊', 0), /等洗壶/)
  tick(s, 2.4)
  assert.equal(s.jug.dock, null)
  assert.equal(closingGuide(s)[0], '取净壶')
  act(s, '取净壶', 1)
  assert.equal(closingGuide(s)[0], '壶座')
  act(s, '壶座', 1)
  assert.equal(s.jug.dock.tea, 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.ok(s.jug)
})
test('过期自动停流，不能向过期壶续新茶，弃茶不重计', () => {
  const s = start()
  s.teaDate = 2
  tick(s, 12)
  assert.equal(s.jug.dock.tea, 500)
  assert.equal(s.tea, 2500)
  s.teaDate = 120
  act(s, '大口阀', 0)
  assert.equal(s.jug.running, false)
  act(s, '壶座', 1)
  s.slots[0] = cup()
  assert.match(act(s, '分茶0', 1), /到期/)
  act(s, '清洗站', 1)
  assert.equal(s.ledger.wasteTea, 500)
  assert.deepEqual(s.ledger.teaLoss, { jug: 500 })
})

test('分茶中断后留杯归壶，两只手互换也不能反复寄放和取回空杯', () => {
  for (const h of [0, 1]) {
    const s = fresh()
    prepareFive(s)
    s.money = 120
    s.tea = 3000
    s.teaDate = s.time + 100
    act(s, '大口阀', 0)
    act(s, '大口阀', 0)
    tick(s, 3)
    act(s, '大口阀', 0)
    act(s, '接单开关', 0)
    act(s, '壶座', h)
    act(s, '取杯', 1 - h)
    const blank = s.hands[1 - h]
    const [id, line] = guide(s, undefined, undefined, true)
    assert.equal(id, '壶座')
    act(s, id, line.includes('右键') ? 1 : 0)
    assert.equal(s.jug.dock.tea, 750)
    assert.equal(s.hands[1 - h], blank)
    assert.equal(s.hands[h], null)
    assert.notEqual(guide(s, undefined, undefined, true)[0], '壶座')
  }
})
