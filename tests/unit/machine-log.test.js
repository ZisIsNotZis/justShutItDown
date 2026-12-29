import { settle } from '../../src/day.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { station } from '../../tools/sim/simulate-pump.mjs'
import { cup } from '../../src/prep.js'
import { decant } from '../../src/decant.js'
import { liveAccount } from '../../src/live-account.js'
import {
  idleReply,
  showMachineLog,
  worked,
  soldTrace,
  deviceCosts,
} from '../../src/machine-log.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
test('计件器两席共享，只付一次，旧档不补记，周账注明覆盖天数', () => {
  const s = room()
  const buy = (seat) => command(s, seat, { id: '计件器', h: 0 })
  s.money = 17
  buy(0)
  assert.ok(!s.ledger.machineLog)
  s.money = 100
  act(s, '定量阀', 0)
  tick(s, 8)
  buy(1)
  buy(0)
  assert.equal(s.money, 32)
  assert.equal(s.ledger.machineLog.at, 8)
  assert.deepEqual(s.ledger.machineLog.rows.定量阀, { touched: 0, sold: 0 })
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.ledger.machineLog.at, 0)
  assert.equal(s.history[0].machineLog.at, 8)
  const lines = []
  showMachineLog(
    [s.history[0], {}],
    (...a) => lines.push(a.join(' ')),
    (...a) => lines.push(a.join(' ')),
  )
  assert.match(lines.join(' '), /有记录 1 天.*定量阀 · 1天 未加工/)
})
test('连续二十锤和联动补茶只各记五份，细帧与中途读档相同，未交杯不计销量', () => {
  for (const steps of [1, 340]) {
    let s = station()
    s.money += 18
    for (const key of ['计件器', '联动泵', '联动泵']) act(s, key, 0)
    for (let i = 0; i < steps; i++) {
      tick(s, 17 / steps)
      if (i === 135) s = reload(s)
    }
    assert.equal(s.press.count, 20)
    assert.equal(s.ledger.machineLog.sold, 0)
    for (const name of ['联动泵', '五杯锤'])
      assert.deepEqual(s.ledger.machineLog.rows[name], { touched: 5, sold: 0 })
  }
})
test('定量奶壶、压盖和摇茶机接力同一杯，错糖未收款，合格后总计一次', () => {
  let s = fresh()
  s.money = 350
  s.book.locals = 3
  for (const key of [
    '计件器',
    '下架melon',
    '摇茶机',
    '装压盖',
    '封杯',
    '左盖仓',
    '接单开关',
  ])
    act(s, key, 0)
  tick(s, 27)
  for (const key of [
    '接单开关',
    '取杯',
    '标签机',
    8,
    '鲜奶',
    '定量奶壶',
    '鲜奶',
    8,
    '清洗站',
  ])
    act(s, key, 0)
  const c = s.slots[8]
  assert.equal(c.label.drink, 'latte')
  assert.equal(c.milk, 130)
  Object.assign(c, { tea: 220, sugar: c.label.sugar, ice: c.label.ice })
  act(s, 8, 0)
  act(s, 11, 0)
  tick(s, 0.8)
  s = reload(s)
  tick(s, 2)
  act(s, 11, 0)
  const logged = liveAccount(s).machineLog
  const ready = s.hands[0]
  assert.equal(ready.shakes, 4)
  const rejected = reload(s)
  rejected.hands[0].sugar++
  act(rejected, '出餐', 0)
  assert.equal(rejected.ledger.machineLog.sold, 0)
  assert.equal(rejected.ledger.errors, 1)
  act(s, '出餐', 0)
  assert.equal(s.served, 1)
  assert.equal(logged.sold, 0)
  assert.equal(s.ledger.machineLog.sold, 1)
  for (const name of ['定量奶壶', '双头压盖', '双头摇茶机'])
    assert.deepEqual(s.ledger.machineLog.rows[name], { touched: 1, sold: 1 })
})
test('空阀漏茶不记，分杯不复制计件记录，倒空后重接另算', () => {
  const s = fresh()
  s.money = 100
  s.tea = 1000
  s.teaDate = 360
  for (const key of ['定量阀', '计件器', '茶阀']) act(s, key, 0)
  tick(s, 0.1)
  const meter = s.ledger.machineLog.rows.定量阀
  assert.equal(meter.touched, 0)
  s.slots[1] = cup()
  tick(s, 0.1)
  act(s, '茶阀', 0)
  act(s, 1, 0)
  s.slots[2] = cup()
  decant(s, 0, 2, 0.1)
  assert.equal(s.hands[0].tea, 0)
  assert.ok(!s.hands[0].trace && !s.slots[2].trace)
  act(s, 1, 0)
  act(s, '茶阀', 0)
  tick(s, 1)
  assert.equal(meter.touched, 2)
})
test('梁叔只在整三天有生意却没用时开口，跳日、半天、没生意或用过都不算', () => {
  const s = fresh()
  s.money = 100
  act(s, '计件器', 0)
  act(s, '双热垫', 0)
  s.day = 4
  s.served = 6
  s.history = [3, 2].map((day) => ({
    ...structuredClone(s.ledger),
    day,
    cups: day,
  }))
  assert.match(idleReply(s), /三天卖了 11 杯，双热垫/)
  for (const change of [
    (d) => d.day--,
    (d) => (d.cups = 0),
    (d) => (d.machineLog.at = 4),
    (d) => d.machineLog.rows.双热垫.touched++,
    (d) => delete d.machineLog,
    (d) => (d.purchases[1].at = 8),
  ]) {
    const a = structuredClone(s)
    change(a.history[0])
    assert.equal(idleReply(a), undefined)
  }
  s.history.push({ ...s.history[1], day: 1 })
  assert.equal(idleReply(s), undefined)
})

test('购价跨过三十张收据仍保留，翻旧账只摊到当晚，每次读档不重复计杯', () => {
  let s = fresh()
  s.money = 600
  act(s, '计件器', 0)
  act(s, '定量阀', 0)
  const stamp = () => {
    const c = {}
    worked(s, c, '定量阀')
    soldTrace(s, c)
  }
  for (let day = 1; day <= 34; day++) {
    assert.equal(s.day, day)
    assert.equal(deviceCosts(s.ledger.machineLog)[0].sold, day - 1)
    stamp()
    s = reload(s)
    assert.equal(deviceCosts(liveAccount(s).machineLog)[0].sold, day)
    settle(s)
    s = reload(s)
    if (day !== 34) act(s, '次日', 0)
  }
  assert.equal(s.history.length, 30)
  assert.ok(!s.history.some((d) => d.purchases))
  for (const d of s.history)
    assert.deepEqual(deviceCosts(d.machineLog), [
      {
        name: '定量阀',
        from: 1,
        cents: 5000,
        sold: d.day,
        perCup: 5000 / d.day,
      },
    ])
})

test('旧档只用可查购价，从装表算起，隔断的日结不拼接', () => {
  let s = fresh()
  s.money = 200
  act(s, '定量阀', 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  act(s, '计件器', 0)
  for (let day = 2; day <= 5; day++) {
    const c = {}
    worked(s, c, '定量阀')
    soldTrace(s, c)
    act(s, '打烊', 0)
    act(s, '次日', 0)
  }
  for (const d of [s.ledger, ...s.history])
    if (d.machineLog) delete d.machineLog.basis
  const full = reload(s)
  assert.equal(deviceCosts(full.ledger.machineLog)[0].sold, 4)
  s.history = s.history.filter((d) => d.day !== 3)
  const gap = reload(s)
  assert.deepEqual(deviceCosts(gap.ledger.machineLog), [
    { name: '定量阀', from: 4, cents: 5000, sold: 2, perCup: 2500 },
  ])
  s.history.pop()
  assert.deepEqual(deviceCosts(reload(s).ledger.machineLog), [])
})
test('拆包提醒只看选中账期，累计分摊包含此前参与的杯子', () => {
  const day = {
    day: 12,
    flows: { 柠檬片: -1200 },
    machineLog: {
      at: 0,
      sold: 0,
      rows: { 电动压头: { touched: 0, sold: 0 } },
      basis: { 电动压头: { from: 9, prior: 4, cents: 2400 } },
    },
  }
  function display(days) {
    const parts = []
    showMachineLog(
      days,
      (tag, t) => parts.push(t),
      (...row) => parts.push(...row),
    )
    return parts.join(' ')
  }
  assert.match(
    display([day]),
    /拆包花了 ¥12.00.*累计到第 12 天.*¥6.00 .*参与交付 4 杯/,
  )
  assert.doesNotMatch(
    display([
      day,
      {
        day: 11,
        machineLog: {
          at: 0,
          sold: 1,
          rows: { 电动压头: { touched: 1, sold: 1 } },
        },
      },
    ]),
    /拆包花了/,
  )
})
