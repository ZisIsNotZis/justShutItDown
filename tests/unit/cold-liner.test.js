import { showMachineLog, soldTrace } from '../../src/machine-log.js'
import { guide } from '../../src/guide.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { runDouble } from '../../tools/sim/simulate-pearl-batch.mjs'
import { prepared } from '../../tools/velvet-fixture.mjs'
import { bagStatus } from '../../src/packing.js'
import { chill, unchill } from '../../src/cold-liner.js'
function chilled() {
  const s = prepared('slush')
  for (let i = 0; i < 3; i++) act(s, '加冰', 0)
  act(s, '搅拌机', 0)
  tick(s, 6)
  act(s, '搅拌机', 0)
  tick(s, 1)
  act(s, '封杯', 0)
  act(s, '打包袋', 1)
  act(s, '制冰机', 1)
  return s
}
test('持袋读档，手取、抽格和台面退杯都只保留已过的半速时间', () => {
  let s = chilled()
  const start = s.hands[0].slushUntil
  const until = s.hands[0].until
  act(s, '袋内取放', 1)
  assert.ok(s.hands[1].cups[0].slushUntil > start)
  tick(s, 8)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '袋内取放', 1)
  assert.equal(s.hands[0].slushUntil, start + 4)
  for (let i = 0; i < 5; i++) {
    act(s, '袋内取放', 1)
    act(s, '袋内取放', 1)
  }
  assert.equal(s.hands[0].slushUntil, start + 4)
  act(s, '袋内取放', 1)
  tick(s, 2)
  act(s, 1, 1)
  assert.equal(s.slots[1].slushUntil, start + 5)
  act(s, 1, 1)
  act(s, '甲位', 1)
  tick(s, 4)
  act(s, '抽甲位0', 0)
  assert.equal(s.hands[0].slushUntil, start + 7)
  assert.equal(s.hands[0].until, until)
  assert.ok(!('chillStart' in s.hands[0]))
})
test('后场旧冰决定截止，费用只扣一次，退袋不退回冰或钱', () => {
  const s = fresh()
  act(s, '打包袋', 0)
  const money = s.money
  s.ice.reserveAges = [110, 10, 5]
  act(s, '制冰机', 0)
  act(s, '制冰机', 0)
  assert.equal(s.hands[0].coldUntil, s.time + 10)
  assert.deepEqual(s.ice.reserveAges, [5])
  assert.equal(s.ice.reserve, 22)
  tick(s, 11)
  assert.match(bagStatus(s, s.hands[0]), /已化/)
  act(s, '打包袋', 0)
  assert.equal(s.money, money - 0.5)
  assert.equal(s.ice.reserve, 22)
})
test('不赊购、不空装、不复活过期冰沙，冰袋先化后恢复常速', () => {
  const s = fresh()
  act(s, '打包袋', 0)
  s.money = 0.49
  act(s, '制冰机', 0)
  assert.equal(s.ice.reserve, 24)
  s.ice.reserve = 1
  s.money = 10
  act(s, '制冰机', 0)
  assert.equal(s.money, 10)
  assert.equal(s.hands[0].used, false)
  const c = { slushUntil: 15 }
  chill({ coldUntil: 32 }, c, 15)
  assert.deepEqual(c, { slushUntil: 15 })
  chill({ coldUntil: 8 }, c, 2)
  assert.equal(c.slushUntil, 18)
  unchill(c, 12)
  assert.deepEqual(c, { slushUntil: 18 })
})
test('每步一秒的四杯双珠，空锅和整锅、不同设备与库存都按时交齐', () => {
  for (const first of [false, true])
    for (const stock of [0, 1, 2, 6])
      for (const stand of [false, true])
        for (const spray of [false, true]) {
          const { s, margin } = runDouble({
            first,
            stock,
            stand,
            spray,
            dt: 1,
            liner: true,
          })
          assert.ok(margin > 0)
          assert.deepEqual(
            [
              s.served,
              s.ledger.flows.隔层冰袋,
              s.ledger.flows.售茶,
              s.ledger.errors,
            ],
            [4, -50, 5600, 0],
          )
        }
})
test('跟单预判甲位冰袋，拿在手里不享受保冷，入袋后可等预订客', () => {
  const s = chilled()
  const o = s.book.queue[0]
  const deadline = s.hands[0].slushUntil
  o.pickupAt = deadline
  act(s, '甲位', 1)
  act(s, '冲洗搅拌机', 1)
  tick(s, 3)
  assert.equal(guide(s)[0], '甲位', guide(s)[1])
  assert.equal(s.hands[0].slushUntil, deadline)
  act(s, '甲位', 0)
  tick(s, deadline - s.time + 4)
  assert.equal(s.served, 1)
})
test('计件器按实收只算一杯，抽出再装仍按第一次时限，晚装不补记', () => {
  for (const early of [true, false]) {
    let s = chilled()
    const o = s.book.queue[0],
      deadline = s.hands[0].slushUntil
    o.pickupAt = deadline
    if (early) {
      act(s, '甲位', 1)
      act(s, '计件器', 1)
      act(s, '甲位', 1)
    }
    act(s, '袋内取放', 1)
    tick(s, 10)
    if (early) {
      act(s, '袋内取放', 1)
      act(s, '袋内取放', 1)
    }
    act(s, '甲位', 1)
    if (!early) act(s, '计件器', 0)
    s = restore(JSON.parse(JSON.stringify(s)))
    assert.equal(s.ledger.machineLog.cold, undefined)
    tick(s, deadline - s.time + 4)
    assert.equal(s.served, 1)
    assert.deepEqual(
      s.ledger.machineLog.cold,
      early ? { sold: 1, past: 1 } : undefined,
    )
  }
})
test('手接与架接混用，周账逐杯合并保冷记录，机器接力不叠加销量', () => {
  const days = [0.31, 1].map(
    (dt) =>
      runDouble({ crew: true, first: true, stand: true, meter: true, dt }).s
        .ledger,
  )
  assert.deepEqual(
    days.map((l) => l.staffLiners),
    [1, 1],
  )
  assert.deepEqual(
    days.map((l) => l.machineLog.rows.接杯架.sold),
    [4, 3],
  )
  const rows = []
  const write = (...a) => rows.push(a.join(' '))
  showMachineLog([...days, {}], write, write)
  assert.match(
    rows.join(' '),
    /参与交付 8 杯.*保冷后交付 8 杯冰沙 其中 1 杯已过原融化时刻/,
  )
})
test('入袋当刻交付只认上一次实际保冷过的时间', () => {
  for (const elapsed of [0, 5]) {
    const s = chilled(),
      c = s.hands[0]
    act(s, '甲位', 1)
    act(s, '计件器', 1)
    act(s, '甲位', 1)
    act(s, '袋内取放', 1)
    if (elapsed) tick(s, elapsed)
    act(s, '袋内取放', 1)
    act(s, '袋内取放', 1)
    assert.equal(c.chillStart, s.time)
    soldTrace(s, c)
    assert.equal(s.ledger.machineLog.cold?.sold ?? 0, elapsed ? 1 : 0)
  }
})
