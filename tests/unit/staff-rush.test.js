import assert from 'node:assert/strict'
import test from 'node:test'
import { act, tick, restore } from '../../src/shop.js'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { staffAlert } from '../../src/staff.js'
import { room, command } from '../../src/coop.js'
let saved
function setup() {
  if (!saved)
    runFestival(festivalMorning(), true, 0, false, 'manual', {
      hand: true,
      drain: true,
      observe(s) {
        saved = structuredClone(s)
      },
    })
  const s = structuredClone(saved)
  act(s, '请店员', 0)
  act(s, '临期先递', 0)
  return s
}
function lift() {
  const s = setup()
  for (let i = 0; i < 60 && !s.staff.hands[1]; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[1]?.cups.length, 3, JSON.stringify(s.staff))
  assert.equal(s.bays.甲位, null)
  assert.equal(s.served, 88)
  return restore(JSON.parse(JSON.stringify(s)))
}
test('阿满提临期团单，读档后停派仍走到窗口交付，袋内三签只结一次', () => {
  const s = lift()
  const x = s.staff.x
  act(s, '临期先递', 0)
  tick(s, 6)
  assert.equal(s.served, 91, JSON.stringify(s.staff))
  assert.ok(x > 3)
  assert.deepEqual(s.book.queue[0].handoffs.at(-1).numbers, [89, 90, 91])
  assert.equal(s.ledger.rushBags, 1)
  assert.equal(s.ledger.rushCups, 3)
  assert.equal(s.staff.served, 0)
  assert.ok(!s.staff.hands.some(Boolean))
})
test('玩家先提、停派、骑手、复秤异常和赶不上的袋，阿满不碰', () => {
  for (const change of [
    (s) => act(s, '甲位', 0),
    (s) => act(s, '临期先递', 0),
    (s) => (s.book.queue[0].riderAt = s.time),
    (s) => (s.bays.甲位.readings = [{ held: true }]),
    (s) => (s.bays.甲位.cups[0].until = s.time + 0.5),
    (s) => (s.bays.甲位.cups[0].pearls = 1),
  ]) {
    const s = setup()
    tick(s, 0.3)
    change(s)
    tick(s, 5)
    assert.equal(s.served, 88)
    assert.ok(!s.staff.hands.some(Boolean))
    assert.ok(!s.ledger.rushBags)
    assert.equal((s.bays.甲位 ?? s.hands[0]).cups.length, 3)
  }
})
test('途中到期，甲位被占退乙位，双位都满等玩家腾位', () => {
  const s = lift()
  const first = s.staff.hands[1].cups[0]
  first.until = s.time + 0.1
  for (const id of ['甲位', '乙位']) {
    act(s, '打包袋', 0)
    act(s, id, 0)
  }
  tick(s, 3)
  assert.match(staffAlert(s), /腾个取餐位/)
  assert.equal(s.staff.hands[1].cups[0], first)
  act(s, '乙位', 0)
  tick(s, 5)
  assert.equal(s.bays.乙位.cups[0], first)
  assert.equal(s.served, 88)
  assert.ok(!s.staff.rushBay)
  assert.ok(!s.ledger.rushBags)
})
test('中途取消，手里废签随原袋完整放回，不重复记收款', () => {
  const s = lift()
  s.book.queue[0].due = s.time + 0.1
  tick(s, 5)
  assert.equal(s.served, 88)
  assert.ok(s.bays.甲位.cups.every((c) => c.label.void))
  assert.ok(!s.staff.hands.some(Boolean))
  assert.ok(!s.ledger.rushBags)
})
test('两席排班牌同时停派，只关闭一次，不能远程派工', () => {
  const s = room(setup())
  const toggle = (seat) =>
    command(s, seat, { id: '临期先递', h: 0, station: '阿满先递' })
  s.positions[0].x = -3
  assert.match(toggle(0), /太远/)
  s.positions[0].x = 1
  s.positions[1].x = 1.8
  assert.match(toggle(0), /下一袋/)
  assert.match(toggle(1), /重新/)
  assert.equal(s.staff.rushDuty, false)
})
test('在第91杯就要装袋时先等等，阿满趁换茶送前面三杯；走位够快则不打断核单', () => {
  for (const reach of [0, 0.5, 1]) {
    const start = festivalMorning()
    act(start, '请店员', 0)
    act(start, '临期先递', 0)
    const { s } = runFestival(start, true, reach, false, 'manual', {
      staff: true,
      drain: true,
      beforePack(world, n) {
        if (n === 91)
          assert.deepEqual(
            world.bays.甲位.cups.map((c) => c.label.n),
            [89, 90],
          )
        if (n === 92 && !reach)
          assert.deepEqual(
            world.book.queue[0].handoffs.at(-1).numbers,
            [89, 90, 91],
          )
      },
    })
    assert.equal(s.phase, 'closed')
    assert.equal(s.served, 100)
    assert.equal(s.history[0].flows.售茶, 76000)
    assert.equal(s.history[0].rushCups ?? 0, reach ? 0 : 3)
    assert.equal(s.history[0].rushBags ?? 0, reach ? 0 : 1)
    assert.equal(s.history[0].errors, 0)
  }
})
test('排满四杯却赶不上核单，阿满在取餐位旁能抢在到期前递出', () => {
  const start = festivalMorning()
  act(start, '撑袋架', 0)
  let s
  runFestival(start, true, 0, false, 'front', {
    thirdSleeve: true,
    beforePack(world, n) {
      if (n === 92) s = structuredClone(world)
    },
  })
  tick(s, s.hands[0].until - s.time - 2.9)
  act(s, '甲位', 0)
  act(s, '请店员', 0)
  act(s, '临期先递', 0)
  const b = s.bays.甲位
  assert.deepEqual(
    b.cups.map((c) => c.label.n),
    [89, 90, 91, 92],
  )
  s.staff.x = 3.47
  s.staff.z = 1.12
  tick(s, 3.1)
  assert.equal(s.served, 92, JSON.stringify([s.staff, b.problem]))
  assert.equal(s.ledger.rushCups, 4)
})
test('出餐口被挡住不会穿人交付，到期后带原袋回台', () => {
  const s = lift()
  const bag = s.staff.hands[1]
  bag.cups[0].until = s.time + 2
  const crowd = [
    { x: 1.95, z: 1.04 },
    { x: 2.34, z: 1.12 },
    { x: 2.73, z: 1.04 },
  ]
  tick(s, 1.5, crowd)
  assert.equal(s.staff.hands[1], bag)
  assert.equal(s.served, 88)
  assert.match(staffAlert(s), /让条路/)
  tick(s, 2.5, crowd)
  assert.equal(s.served, 88)
  assert.equal(s.bays.甲位, bag)
})
test('装袋没派先递也报临期，超时指出具体杯号，留给店主抽杯', () => {
  const s = setup()
  act(s, '临期先递', 0)
  act(s, '店员装袋', 0)
  tick(s, 0.2)
  assert.match(staffAlert(s), /甲位余 .*秒，先递袋/)
  s.bays.甲位.cups[0].until = s.time
  tick(s, 1)
  assert.match(staffAlert(s), /甲位第89杯过期/)
  assert.equal(s.bays.甲位.cups.length, 3)
})

test('校庆补袋兼临期先递，先放第92杯再换茶，三种走位都能交齐', () => {
  for (const reach of [0, 0.5, 1]) {
    const start = festivalMorning()
    for (const id of ['撑袋架', '请店员', '临期先递']) act(start, id, 0)
    for (const id of ['撑袋架', '订袋']) act(start, id, 1)
    const { s } = runFestival(start, true, reach, false, 'staff', {
      physical: true,
      staff: true,
      drain: true,
      stageBeforeRefill: 92,
      beforeTea(world, n) {
        if (n === 92) assert.equal(world.slots[1].label.n, n)
      },
    })
    const d = s.history[0]
    assert.equal(s.phase, 'closed')
    assert.equal(s.served, 100)
    assert.equal(d.rushCups ?? 0, reach ? 0 : 3)
    assert.equal(d.bagSupply.byStaff, 20)
    assert.equal(d.flows.打包袋, -425)
    assert.equal(d.flows.售茶, 76000)
    assert.equal(d.errors, 0)
  }
})
