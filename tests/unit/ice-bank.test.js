import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { trackPlaces } from '../../src/occupancy.js'
import { cup } from '../../src/prep.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function install(s = fresh()) {
  s.money = 100
  s.ledger.opening = 10000
  act(s, '扩容仓', 0)
  return s
}
test('加仓只增加空间，出冰仍每三十秒一批，停蓄保留存冰和基础仓生产', () => {
  let s = install()
  assert.equal(s.ice.reserve, 24)
  tick(s, 29)
  s = reload(s)
  tick(s, 1)
  assert.equal(s.ice.reserve, 30)
  act(s, '扩容仓', 0)
  tick(s, 90)
  assert.equal(s.ice.reserve, 30)
  assert.equal(s.money, 57.94)
  s.ice.bin = 0
  act(s, '制冰机', 0)
  assert.equal(s.ice.reserve, 18)
  tick(s, 90)
  assert.equal(s.ice.reserve, 24)
  act(s, '制冰机', 0)
  assert.equal(s.ice.reserve, 36)
  assert.equal(s.ice.reserveAges.length, 12)
  assert.equal(s.ledger.bankIce, 6)
  act(s, '洗退冰槽', 0)
  act(s, '扩容仓', 0)
  tick(s, 60)
  assert.equal(s.ice.reserve, 36)
  assert.equal(s.ledger.flows.扩容制冰水电, -18)
})
test('夜补只扣扩容实际新增，收班读档次晨不重复收钱，停蓄不清仓', () => {
  for (const on of [true, false]) {
    let s = install()
    tick(s, 30)
    if (!on) act(s, '扩容仓', 0)
    act(s, '打烊', 0)
    const after = on ? 36 : 30
    assert.deepEqual(s.history[0].iceNight, {
      before: 30,
      made: after - 30,
      after,
    })
    assert.equal(s.history[0].flows.扩容制冰水电, 24 - after)
    const balance = s.money
    s = reload(s)
    act(s, '次日', 0)
    assert.equal(s.ice.reserve, after)
    assert.equal(s.iceBank, on)
    assert.equal(s.money, balance)
    assert.equal(s.ice.bin, 0)
    assert.equal(s.ledger.bankIce, undefined)
  }
})
test('双人同帧购仓只收一次，旧按键不能停蓄，持杯不切档', () => {
  const s = room()
  s.money = 100
  const id = '扩容仓'
  const places = trackPlaces()
  const data = { id, h: 0, revision: places.snapshot(s)[id] }
  const click = (i) => places.apply(s, data, {}, () => command(s, i, data))
  for (const p of s.positions) Object.assign(p, { x: -2.55, z: 1.65 })
  click(0)
  assert.match(click(1), /变/)
  assert.equal(s.money, 58)
  s.hands[0] = cup()
  act(s, id, 0)
  assert.ok(s.iceBank)
})

test('十二只冰沙杯依次取三份，夜蓄一桶能顶过前两轮补冰', () => {
  const waits = []
  for (const bank of [false, true]) {
    const s = bank ? install() : fresh()
    act(s, '打烊', 0)
    act(s, '次日', 0)
    act(s, '整包杯', 0)
    act(s, '取杯', 0)
    let waiting = 0
    for (let i = 0; i < 12; i++) {
      const reply = act(s, '取杯', 0)
      assert.ok(s.hands[0], i + ' ' + reply)
      const c = s.hands[0]
      c.label = { drink: 'slush', ice: true }
      for (let j = 0; j < 3; j++) {
        if (!s.ice.reserve) {
          const remaining = s.ice.remaining
          tick(s, remaining)
          waiting += remaining
        }
        act(s, '制冰机', 0)
        tick(s, 0.3)
      }
      assert.equal(c.ice, 3)
      act(s, i + 1, 0)
      assert.equal(s.slots[i + 1], c)
    }
    waits.push(waiting)
  }
  assert.ok(Math.abs(waits[0] - 51) < 1e-6)
  assert.equal(waits[1], 0)
})

test('试算和预留都含夜补，只扣未制的部分，退冰不能抵夜补', async () => {
  const { liveAccount } = await import('../../src/live-account.js')
  const { settlementReserve } = await import('../../src/case-budget.js')
  const s = install()
  const initial = settlementReserve(s)
  const estimate = liveAccount(s)
  assert.equal(estimate.night, 12)
  tick(s, 30)
  assert.equal(liveAccount(s).net, estimate.net)
  assert.equal(settlementReserve(s), initial - 6)
  s.ice.reserveAges = [2, 2]
  assert.equal(liveAccount(s).night, 8)
  act(s, '洗退冰槽', 0)
  tick(s, 2)
  const last = liveAccount(s)
  act(s, '打烊', 0)
  assert.equal(last.net, s.history[0].net)
})
