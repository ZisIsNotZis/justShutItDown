import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { washSeconds } from '../../src/melon.js'
import { relay } from '../../tools/sim/simulate-relay.mjs'
import { heatWater, prepareFive } from '../../src/simulate-prep.js'

function pair() {
  const s = relay()
  act(s, '接杯区域', 0)
  act(s, '接杯区域', 0)
  act(s, '联动泵', 0)
  tick(s, 7.7)
  assert.deepEqual(
    s.staff.hands.map((c) => c?.label.n),
    [2, 1],
  )
  assert.equal(s.press.stage, 'dose')
  return s
}
test('双手接杯途中存档，暂停仍逐杯加冰封杯交付，恢复后收齐余杯', () => {
  const s = restore(JSON.parse(JSON.stringify(pair())))
  act(s, '请店员', 0)
  tick(s, 15)
  assert.equal(s.served, 2)
  assert.equal(s.ice.bin, 10)
  assert.equal(s.money, 22)
  assert.deepEqual(s.staff.hands, [null, null])
  act(s, '请店员', 0)
  tick(s, 24)
  assert.equal(s.staff.served, 5)
  assert.equal(s.ice.bin, 7)
  assert.equal(s.money, 43)
})
test('双手在途改派后超时，废签和原杯分开退回右排', () => {
  const s = pair()
  act(s, '接杯区域', 0)
  assert.equal(s.staff.assignment, 3)
  act(s, '接杯区域', 0)
  s.book.queue[0].due = s.time + 0.1
  tick(s, 10)
  assert.equal(s.staff.assignment, 0)
  assert.equal(s.staff.served, 0)
  assert.equal(s.ledger.missed, 5)
  assert.deepEqual(s.staff.hands, [null, null])
  assert.deepEqual(
    s.slots.slice(8, 10).map((c) => c.label.n),
    [1, 2],
  )
  assert.ok(s.slots.slice(8, 10).every((c) => c.label.void))
})
test('玩家拿走第二杯，阿满只取实际存在的杯子', () => {
  const s = relay()
  act(s, '接杯区域', 0)
  act(s, '接杯区域', 0)
  act(s, '联动泵', 0)
  for (let i = 0; i < 90 && s.staff.task !== '再接一杯'; i++) tick(s, 0.1)
  assert.equal(s.staff.target, 4)
  act(s, 4, 0)
  assert.equal(s.hands[0].label.n, 2)
  tick(s, 40)
  assert.equal(s.staff.served, 4)
  assert.equal(s.hands[0].label.n, 2)
  assert.equal(s.book.queue[0].left, 1)
})
function run(mode, player) {
  let s = fresh()
  s.book.visits = 5
  s.book.contracts = 2
  s.money = 300
  const use = (id, h = 0) => act(s, id, h)
  for (const id of [
    '五杯锤',
    '大口阀',
    '联动泵',
    '请店员',
    '接单开关',
    '接单开关',
  ])
    use(id)
  for (let i = 0; i < mode; i++) use('接杯区域')
  heatWater(s, 3, player)
  const wait = (condition) => {
    for (let i = 0; i < 650 && !condition(); i++) tick(s, 0.1, player)
    assert.ok(
      condition(),
      JSON.stringify([s.time, s.staff, s.press, s.jug, s.served]),
    )
  }
  prepareFive(s, player)
  for (let n = 0; n < 20; n++) {
    if (n === 8) use('订茶')
    if (n === 10) {
      use('收茶')
      use('茶包')
    }
    if ([1, 7, 13].includes(n)) use('订三箱')
    if (s.press.dirtyUntil && s.press.dirtyUntil < s.time + 40) use('洗锤头')
    if (!s.tea) {
      use('茶包')
      use('泡茶')
      tick(s, 8, player)
      use('泡茶')
      use('取茶渣')
      use('倒掉')
      use('清洗站')
    }
    if (s.jug.dock.until < s.time + 65) {
      use('壶座')
      use('清洗站')
      tick(s, 2.4, player)
      use('取净壶')
      use('壶座')
    }
    use('大口阀')
    tick(s, 6, player)
    if (s.jug.running) use('大口阀')
    assert.ok(
      Math.abs(s.jug.dock.tea - 1500) < 1e-7,
      JSON.stringify([n, s.jug, s.tea, s.brew, s.leaves, s.hands]),
    )
    wait(() => s.slots.slice(3, 8).every((c) => !c))
    use('五连杯')
    use('瓜盆', 1)
    for (let i = 3; i <= 7; i++) {
      use(i)
      use(i, 1)
    }
    use('瓜盆', 1)
    use('标签机')
    for (let i = 3; i <= 7; i++) use(i)
    const msg = use('联动泵', 1)
    assert.ok(s.press.linked, msg)
    if (n < 19) prepareFive(s, player)
    if (n === 9) s = restore(JSON.parse(JSON.stringify(s)))
    wait(() => s.press.stage === 'idle')
    assert.equal(s.press.filled, 5)
  }
  wait(() => s.staff.served === 100)
  assert.equal(s.ledger.flows.工资, -2400)
  assert.equal(s.ledger.flows.售茶, 70000)
  assert.equal(s.supply.received, 9)
  assert.equal(s.press.count, 400)
  assert.equal(s.ledger.spilled, 0)
  assert.equal(s.book.queue.length, 0)
  return [s.time, s.staff.walked, s.money]
}
test('冷机百杯，联动时备下一颗瓜，阿满双手比单手少走路且不漏收', () => {
  const one = run(1),
    two = run(2)
  assert.equal(one[2], two[2])
  assert.equal(two[2], 650)
  assert.ok(two[0] < one[0])
  assert.ok(two[1] < one[1])
  console.log('阿满百杯 秒/米/余额', one, two)
})

test('店员分段推进时，冲洗未满不能取，满时立即可取瓜', () => {
  for (const early of [0, 0.001]) {
    const s = fresh()
    act(s, '请店员', 0)
    tick(s, 6)
    act(s, '取瓜', 0)
    act(s, '洗瓜', 0)
    tick(s, washSeconds - early)
    act(s, '洗瓜', 0)
    if (early) assert.equal(s.hands[0], null)
    else assert.equal(s.hands[0].washed, true)
  }
})
test('左排明确交接前不伸手，锤头注茶未完不可抢杯', () => {
  const s = relay()
  act(s, '联动泵', 0)
  tick(s, 3)
  assert.equal(s.staff.task, '候单')
  act(s, '接杯区域', 0)
  act(s, 3, 0)
  tick(s, 2.42)
  assert.equal(s.press.stage, 'dose')
  assert.ok(s.slots[4].tea > 270)
  assert.equal(s.staff.task, '等联动泵')
  assert.deepEqual(s.staff.hands, [null, null])
  assert.equal(s.staff.progress, 0)
  tick(s, 0.3)
  assert.equal(s.staff.target, 4)
})

test('百杯交接时茶桶前站人，店员绕开并交清订单', () => {
  const empty = run(2)
  const occupied = run(2, { x: 0, z: 1.54 })
  assert.equal(occupied[2], empty[2])
  assert.ok(occupied[1] > empty[1])
  console.log('百杯空道与茶桶前站人 秒/米/余额', empty, occupied)
})
