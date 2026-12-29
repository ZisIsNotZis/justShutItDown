import { betweenOrders } from '../../src/between-orders.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore, act, tick } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { moduleLocation } from '../../src/layout.js'
import { tasks } from '../../src/hygiene.js'
import { washPhase, pose, home } from '../../src/press.js'
import { equipmentQuote } from '../../src/equipment-quote.js'
import { station } from '../../tools/sim/simulate-pump.mjs'
import { showMachineLog } from '../../src/machine-log.js'

const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function setup() {
  const s = fresh()
  s.money = 200
  for (const key of ['五杯锤', '计件器', '定时洗锤']) act(s, key, 0)
  return s
}
test('定时洗锤不空转，剩十六秒才触发，消毒排水期间不误放行或重记', () => {
  let s = setup()
  tick(s, 30)
  assert.equal(s.ledger.machineLog.pressUse, undefined)
  s.press.dirtyUntil = 50
  tick(s, 3.99)
  assert.equal(s.press.stage, 'idle')
  tick(s, 0.02)
  for (const [dt, expected] of [
    [0.65, '冲净果渣'],
    [1, '锤头消毒'],
    [1, '排水回升'],
  ]) {
    tick(s, dt)
    s = reload(s)
    assert.equal(washPhase(s), expected)
    assert.equal(s.press.dirtyUntil, 50)
    assert.ok(tasks(s).includes('等锤头洗净排水'))
    for (const id of ['五杯锤', '洗锤头', '定时洗锤', '打烊']) act(s, id, 0)
    assert.notEqual(s.phase, 'closed')
    assert.equal(s.press.next, 37)
    assert.equal(pose(s)[0], home)
  }
  tick(s, 0.35)
  assert.equal(s.press.stage, 'idle')
  assert.equal(s.press.dirtyUntil, null)
  assert.deepEqual(s.ledger.machineLog.pressUse, {
    starts: 0,
    washes: 1,
    timed: 1,
    hits: 0,
  })
  const lines = []
  showMachineLog(
    [s.ledger],
    () => {},
    (...a) => lines.push(a),
  )
  assert.ok(
    lines.some(([name, value]) => name === '其中定时自洗' && value === '1 次'),
  )
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.ok(s.press.timedWash)
  assert.equal(s.ledger.machineLog.pressUse, undefined)
})
test('临时开启没有倒算清洗进度，玩家提前冲洗只计手动一次', () => {
  const s = setup()
  act(s, '定时洗锤', 0)
  s.press.dirtyUntil = 2
  tick(s, 10)
  assert.equal(s.press.dirtyUntil, 2)
  act(s, '定时洗锤', 0)
  assert.equal(s.press.next, 13)
  tick(s, 3)
  s.press.dirtyUntil = 45
  act(s, '洗锤头', 0)
  tick(s, 50)
  assert.equal(s.ledger.machineLog.pressUse.timed, 1)
  assert.equal(s.ledger.machineLog.pressUse.washes, 2)
})
test('泵管触及短期茶，等联动补茶和回位完成才洗。跨过整段与分帧读档一致', () => {
  function run(split) {
    let s = station()
    s.money = 150
    for (const id of ['计件器', '定时洗锤', '联动泵']) act(s, id, 0)
    s.jug.dock.until = s.time + 17
    act(s, '联动泵', 0)
    if (split) {
      tick(s, 2)
      assert.equal(s.press.stage, 'dose')
      for (let i = 0; i < 180; i++) {
        tick(s, 0.1)
        if (i % 9 === 0) s = reload(s)
        if (s.press.stage === 'wash') assert.equal(s.press.filled, 5)
      }
    } else tick(s, 20)
    assert.equal(s.press.filled, 5)
    assert.equal(s.press.dirtyUntil, null)
    assert.equal(s.ledger.machineLog.pressUse.timed, 1)
    assert.equal(s.jug.dock.tea, 0)
    return [s.press, s.slots.slice(3, 8).map((c) => [c.hits, c.tea, c.until])]
  }
  assert.deepEqual(run(true), run(false))
})
test('双席定时器安装判距、旧操作保护、关掉再开不重复扣款', () => {
  const s = room(fresh())
  const id = '定时洗锤'
  s.money = 105
  act(s, '五杯锤', 0)
  assert.match(equipmentQuote(s, id), /还差 ¥1\.00/)
  act(s, id, 0)
  assert.equal(s.money, 17)
  assert.equal(s.press.timedWash, undefined)
  s.money = 18
  const req = { id, h: 0, station: moduleLocation(s, id) }
  s.positions[1].x = 3
  assert.match(command(s, 1, req), /远/)
  s.positions[1].x = -2
  command(s, 1, req)
  assert.equal(s.money, 0)
  assert.match(command(s, 0, req), /自洗开关已变/)
  for (const enabled of [false, true]) {
    command(s, 1, { ...req, station: moduleLocation(s, id) })
    assert.equal(s.press.timedWash, enabled)
  }
  assert.equal(s.ledger.purchases.filter((x) => x.name === id).length, 1)
})
test('空档提醒只在快过期、空手、未托管时引导提前洗', () => {
  const s = setup()
  s.book.accepting = true
  s.press.dirtyUntil = s.time + 16
  const hint = () => betweenOrders(s, true, true)[0]
  assert.equal(hint(), null)
  act(s, '定时洗锤', 0)
  assert.equal(betweenOrders(s, true)[0], null)
  assert.equal(hint(), '洗锤头')
  s.clean.hands[0] = true
  assert.equal(hint(), null)
  s.clean.hands[0] = false
  s.hands[1] = { tool: '捣棒' }
  assert.equal(hint(), null)
  s.hands[1] = null
  act(s, '洗锤头', 0)
  assert.equal(hint(), null)
})
test('小票只对单班重复手洗提示空档操作，跨班和定时自洗不凑数', () => {
  function suggests(...cycles) {
    const notes = []
    showMachineLog(
      cycles.map((pressUse) => ({
        machineLog: {
          pressUse: { starts: 0, hits: 0, ...pressUse },
          rows: {},
          sold: 0,
        },
      })),
      (_, note) => notes.push(note),
      () => {},
    )
    return notes.some((n) => n.includes('趁等客先洗'))
  }
  assert.ok(suggests({ washes: 3 }))
  assert.ok(!suggests({ washes: 2 }, { washes: 1 }))
  assert.ok(!suggests({ washes: 8, timed: 7 }))
})
