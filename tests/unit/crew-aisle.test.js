import test from 'node:test'
import assert from 'node:assert/strict'
import { standby, sidestep, clearance } from '../../src/aisle.js'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { act } from '../../src/shop.js'
test('等活时给订奶牌让位，短距离晃动不折返，也不占同事要去的工位', () => {
  const home = { x: 0.96, z: 2.26 },
    p = { x: 1.205, z: 1.72 }
  const spot = standby(home, home, p)
  assert.notEqual(spot, home)
  const w = { ...spot, standby: spot }
  p.z = 1.48
  assert.deepEqual(standby(w, home, p), spot)
  assert.notDeepEqual(standby(w, home, p, spot), spot)
  assert.equal(standby(w, home, null), home)
})
test('两人互堵糖泵与奶架时，侧移仍避开身边第三人', () => {
  const from = { x: -0.125, z: 2.52 },
    pump = { x: 0.21, z: 2.24 },
    other = { x: 0.86, z: 2.24 },
    third = { x: -0.67, z: 2.52 }
  const end = sidestep(from, pump, [other, third])
  for (const p of [pump, other, third])
    assert.ok(Math.hypot(p.x - end.x, p.z - end.z) >= clearance)
})
test('校庆百杯从主桶到双桶，阿满接杯和现教两种份量都能与小禾并班交清', () => {
  const morning = festivalMorning()
  for (const mode of [
    'main',
    'dual',
    'pack',
    'flow',
    'supply',
    'teach',
    'near',
    'trained',
  ]) {
    const s = structuredClone(morning)
    const finishCrew = [
        'pack',
        'flow',
        'supply',
        'teach',
        'near',
        'trained',
      ].includes(mode),
      teach = ['teach', 'near', 'trained'].includes(mode)
    if (finishCrew)
      for (const id of ['请店员', '店员装袋', '店员补冰']) act(s, id, 0)
    if (mode === 'near') act(s, '阀旁接杯', 0)
    for (const id of ['请备料员', '店员备瓜', '店员干珠', '店员收奶'])
      act(s, id, 0)
    if (mode !== 'main')
      for (const id of ['定量阀', '备茶桶', '备桶提篮器', '空桶自补'])
        act(s, id, 0)
    for (const id of ['自动提篮', '装预投仓', '店员管茶']) act(s, id, 0)
    if (mode === 'supply') act(s, '店员订奶', 0)
    if (teach) act(s, '店员奶糖', 1)
    if (mode !== 'main') act(s, '备桶提篮器', 1)
    act(s, '店员管茶', 1)
    act(s, '店员煮珠', 0)
    const finisher = s.staff
    const { work, brews, pots, end } = runFestival(
      s,
      true,
      1,
      false,
      'manual',
      {
        physical: true,
        pipeline: ['flow', 'supply', 'trained', 'near'].includes(mode),
        finishCrew,
        teach,
      },
    )
    console.log(mode, work, end, s.history[0].net)
    assert.equal(s.served, 100)
    assert.equal(pots, 10)
    assert.equal(brews, s.ledger.prepper.teaWaste)
    assert.equal(s.ledger.prepper.milkShelved, 10)
    assert.equal(s.ledger.prepper.dryShelved, 20)
    if (mode === 'supply') {
      assert.equal(s.ledger.caseOrders.milk, 5000)
      assert.equal(s.ledger.flows.鲜奶进货, -5000)
      assert.equal(s.ledger.wasteMilk || 0, 0)
    }
    if (finishCrew) assert.equal(finisher.packed, 100)
    if (teach) assert.deepEqual(s.ledger.portionLessons, [1, 2])
    if (mode !== 'main') assert.ok(s.ledger.autoTea > 0)
    assert.ok(work.blocked < 60)
  }
})
