import { staffAlert } from '../../src/staff.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { recipe } from '../../src/drinks.js'
import { handover } from '../../tools/mixed-sugar.mjs'
import { earnParty } from '../../tools/sim/simulate-party.mjs'
function dual(s) {
  for (let i = 0; i < 3; i++) act(s, '接杯区域', 0)
  act(s, '店员奶糖', 0)
  return s
}
test('右排双手拿不同糖度，两个杯号各走一次奶柜糖泵，中途读档', () => {
  let s = dual(handover())
  tick(s, 3.2)
  assert.deepEqual(
    s.staff.hands.map((c) => c.label.n),
    [4, 3],
  )
  s = restore(JSON.parse(JSON.stringify(s)))
  const actions = []
  for (let i = 0; i < 100; i++) {
    const { left } = s.syrup,
      { milk } = s.kitchen
    tick(s, 0.1)
    if (left !== s.syrup.left || milk !== s.kitchen.milk)
      actions.push([s.staff.target, s.staff.hands[s.staff.hand].label.n])
  }
  assert.deepEqual(actions, [
    ['鲜奶', 3],
    ['鲜奶', 4],
    ['读签头', 3],
    ['读签头', 4],
  ])
  assert.equal(s.staff.served, 2)
  assert.equal(s.syrup.left, 17)
  assert.equal(s.ledger.flows.售茶, 1900)
})
test('取第二杯途中被人抢先，或库存只够一杯，先交第一杯', () => {
  for (const problem of ['拿走', '奶', '糖']) {
    const s = dual(handover())
    if (problem === '奶') s.kitchen.milk = 130
    if (problem === '糖') s.syrup.left = 1
    tick(s, 2.7)
    if (problem === '拿走') act(s, 9, 0)
    tick(s, 8)
    assert.equal(s.staff.served, 1)
    assert.equal((s.hands[0] ?? s.slots[9]).label.n, 4)
    assert.equal(s.ledger.flows.糖浆, -10)
  }
})
function party(paired, people, leave = 35) {
  const s = earnParty()
  const use = (id) => act(s, id, 0)
  for (const id of [
    '上架melon',
    '上架jasmine',
    '制冰机',
    '加冰',
    '鲜奶',
    '读签头',
    '接单开关',
    '接单开关',
  ])
    use(id)
  tick(s, 3)
  use('请店员')
  use('店员装袋')
  if (paired) dual(s)
  else use('店员奶糖')
  for (const bay of ['甲位', '乙位']) {
    use('打包袋')
    use(bay)
  }
  assert.equal(s.syrup.left, 0)
  let warned = false
  const start = s.time
  let pairs = 0,
    sidePacks = 0
  while (s.time - start < 200 && s.served < 13) {
    for (let i = 8; i < 13 && s.printer.roll.length; i++) {
      if (s.slots[i]) continue
      use('取杯')
      use('标签机')
      const c = s.hands[0],
        r = recipe(c.label)
      Object.assign(c, {
        tea: r.tea,
        fruit: !!r.fruit,
        hits: r.fruit ? 4 : 0,
        until: s.time + 180,
      })
      use(i)
    }
    const both = () => s.staff.hands.every((c) => c?.label)
    if (people && s.time - start >= 20)
      people[0].x = s.time - start < leave ? 3.6 : -3.6
    const packed = s.staff.packed ?? 0
    const was = both()
    tick(s, 0.1, people)
    if (
      s.staff.task === '装袋' &&
      s.staff.target === '甲位' &&
      s.staff.packed > packed &&
      s.staff.z === 1.03
    )
      sidePacks++
    if (!was && both()) pairs++
    if (!warned && staffAlert(s).includes('换糖瓶')) {
      if (!people) assert.equal(s.staff.task, '接杯')
      warned = true
      for (const id of ['糖瓶架', '糖泵', '糖瓶架']) use(id)
      if (people) tick(s, 0.1, people)
      assert.equal(staffAlert(s), '')
    }
  }
  if (people) assert.ok(sidePacks > 0)
  assert.ok(warned)
  assert.equal(s.served, 13, s.staff.task)
  assert.equal(s.staff.packed, 12)
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.ledger.flows.售茶, 8700)
  assert.equal(s.ledger.flows.糖浆, -40)
  return {
    seconds: +(s.time - start).toFixed(1),
    metres: +s.staff.walked.toFixed(2),
    pairs,
    sidePacks,
  }
}
test('跑团十二杯接龙和小叶同时来，持续补右排，装袋直交都不漏', () => {
  const single = party(false),
    paired = party(true),
    busy = party(true, [
      { x: 1.1, z: 0.88 },
      { x: -0.7, z: 1.5 },
    ])
  const permanent = party(
    true,
    [
      { x: 1.1, z: 0.88 },
      { x: -0.7, z: 1.5 },
    ],
    Infinity,
  )
  console.log({ single, paired, busy, permanent })
  assert.ok(paired.pairs > 0)
  assert.ok(paired.metres < single.metres)
})
test('双席堵住两处冰源，先交去冰珍珠杯，读档后从让出的那一头取冰', () => {
  for (const open of [0, 1]) {
    let s = dual(handover())
    tick(s, 4.5)
    const people = [
      { x: 1.1, z: 1.12 },
      { x: -2.64, z: 2.24 },
    ]
    tick(s, 7, people)
    assert.equal(s.staff.served, 1)
    assert.equal(s.staff.hands[1].label.n, 3)
    assert.equal(s.staff.hands[0], null)
    assert.match(staffAlert(s), /给我让一头/)
    assert.equal(s.ice.bin, 12)
    assert.equal(s.ice.reserve, 24)
    s = restore(JSON.parse(JSON.stringify(s)))
    const destination = people.splice(open, 1)[0]
    for (let i = 0; i < 160 && s.staff.served < 2; i++) {
      const before = s.ice.bin + s.ice.reserve
      tick(s, 0.1, people)
      if (before > s.ice.bin + s.ice.reserve) {
        assert.equal(s.staff.x, destination.x)
        assert.equal(s.staff.z, destination.z)
      }
    }
    assert.equal(s.staff.served, 2)
    assert.equal(s.ice.bin, open ? 12 : 11)
    assert.equal(s.ice.reserve, open ? 23 : 24)
    assert.equal(s.ledger.flows.售茶, 1900)
    assert.equal(s.syrup.left, 17)
    assert.equal(s.kitchen.milk, 520)
  }
})
