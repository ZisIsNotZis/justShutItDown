import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { heatWater } from '../../src/simulate-prep.js'

function line(ml = 100) {
  const s = fresh()
  s.money = 200
  for (const key of ['备茶桶', '空桶自补', '定量阀', '杯签感应']) act(s, key, 0)
  heatWater(s)
  s.tea = ml
  s.teaDate = 120
  act(s, '茶包', 0)
  act(s, '备茶桶', 0)
  tick(s, 8)
  act(s, '备茶桶', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  s.hands[0] = { ...cup(), fruit: true, hits: 4, until: 200 }
  act(s, '标签机', 0)
  return s
}
function advance(s, duration, step) {
  const end = s.time + duration
  while (s.time < end - 1e-8) tick(s, Math.min(end - s.time, step))
}
for (const step of [8, 0.05, 0.137]) {
  test('主桶百毫升接续到三百，只响一次到量，帧长 ' + step, () => {
    const s = line()
    act(s, 1, 0)
    advance(s, 4, step)
    assert.equal(s.open, false)
    assert.ok(Math.abs(s.slots[1].tea - 300) < 1e-7)
    assert.equal(s.slots[1].until, 120)
    assert.equal(s.ledger.autoTea, 3000)
    assert.ok(Math.abs(s.reserve.tea - 250) < 1e-6)
    assert.ok(Math.abs(s.tea - 2550) < 1e-6)
    assert.equal(s.valveStop.seq, 1)
    assert.equal(s.valveStop.ok, true)
    assert.equal(s.spill, 0)
  })
}
test('正好见底时读档，搭档拿走后继续补桶，空位不接茶，放回只补缺口', () => {
  let s = room(line())
  s.positions[0].x = s.positions[1].x = 0
  const use = (seat) => command(s, seat, { id: 1, h: 0 })
  use(0)
  tick(s, 1.25)
  assert.equal(s.tea, 0)
  assert.equal(s.open, true)
  assert.equal(s.valveRemaining, 200)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 0)
  assert.equal(s.open, true)
  use(1)
  assert.equal(s.open, false)
  tick(s, 1)
  assert.equal(s.tea, 1000)
  assert.equal(s.partner.hands[0].tea, 100)
  assert.equal(s.spill, 0)
  use(1)
  tick(s, 3)
  assert.equal(s.slots[1].tea, 300)
  assert.equal(s.tea, 2800)
  assert.equal(s.slots[1].until, 120)
  assert.equal(s.valveStop.seq, 1)
})
test('只有感应开且镜头清洁才续接，关闭、污染、遮挡均停在旧桶余量', () => {
  for (const mode of ['关闭', '镜头脏', '盖住', '失效']) {
    const s = line()
    if (mode === '关闭') act(s, '杯签感应', 1)
    act(s, 1, 0)
    if (mode === '关闭') act(s, '茶阀', 0)
    tick(s, 1)
    if (mode === '镜头脏') s.clean.sensorSmear = 2
    if (mode === '盖住') s.slots[1].lid = true
    if (mode === '失效') s.slots[1].label.void = true
    tick(s, 5)
    assert.equal(s.open, false)
    assert.equal(s.slots[1].tea + s.ledger.spilled, 100)
    assert.equal(s.tea, 3000)
    assert.equal(s.valveStop.ok, false)
  }
})
test('订单或杯内原料到期时停，见底前后按同一时钟计算', () => {
  for (const step of [5, 0.05, 0.137])
    for (const end of [0.75, 1.25, 1.75])
      for (const reason of ['茶', '杯', '订单']) {
        const s = line()
        if (reason === '茶') s.teaDate = s.time + end
        if (reason === '杯') s.hands[0].until = s.time + end
        if (reason === '订单') s.book.queue[0].due = s.time + end
        act(s, 1, 0)
        advance(s, 5, step)
        assert.ok(Math.abs(s.slots[1].tea - 80 * end) < 1e-6, [
          step,
          end,
          reason,
          s.slots[1].tea,
        ])
        assert.equal(s.open, false)
        assert.equal(s.valveStop.ok, false)
        assert.ok(
          Math.abs(s.slots[1].tea + s.tea + s.reserve.tea - 3100) < 1e-6,
        )
      }
})
test('备桶自动提篮在见底前、同时或之后，迟到不追开', () => {
  for (const step of [6, 0.05, 0.137])
    for (const lift of [1, 1.25, 1.5]) {
      const s = line()
      Object.assign(s.reserve, {
        autoLift: true,
        brew: lift,
        tea: 0,
        teaDate: null,
      })
      s.reserve.leaves.spent = false
      act(s, 1, 0)
      advance(s, 6, step)
      const expected = lift > 1.25 ? 100 : 300
      assert.ok(Math.abs(s.slots[1].tea - expected) < 1e-6, [
        step,
        lift,
        s.slots[1].tea,
      ])
      assert.equal(s.valveStop.seq, 1)
      assert.ok(Math.abs(s.tea + expected - 3100) < 1e-6)
    }
})
test('短缺时手动关阀不自行重启，临期备桶不触发', () => {
  for (const mode of ['手停', '临期', '停用自补']) {
    const s = line()
    if (mode === '临期') s.reserve.teaDate = s.time + 4
    if (mode === '停用自补') act(s, '停用自补', 1)
    act(s, 1, 0)
    tick(s, 1.25)
    if (mode === '手停') act(s, '茶阀', 1)
    tick(s, 4)
    assert.equal(s.slots[1].tea, 100)
    assert.equal(s.open, false)
    assert.equal(s.tea, mode === '手停' ? 3000 : 0)
  }
})

test('空桶放杯只跟已经能流动的备茶，第一帧取走不会漏茶', () => {
  for (const how of ['自动', '手开', '无备茶', '拿走']) {
    const s = line()
    s.tea = 0
    if (how === '手开') {
      act(s, '停用自补', 1)
      act(s, '备茶下放', 1)
    }
    if (how === '无备茶') s.reserve.tea = 0
    act(s, 1, 0)
    assert.equal(s.open, how !== '无备茶')
    if (how === '拿走') act(s, 1, 1)
    tick(s, 4)
    const expected = ['自动', '手开'].includes(how) ? 300 : 0
    assert.equal(s.slots[1]?.tea ?? 0, expected)
    assert.equal(s.tea, how === '无备茶' ? 0 : 3000 - expected)
    assert.equal(s.spill, 0)
  }
})
