import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { printFestival } from '../../src/century.js'
import { showMachineLog, deviceCosts } from '../../src/machine-log.js'
import { runFestival } from '../../tools/sim/simulate-festival.mjs'
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' vs ' + b)
function setup() {
  const s = fresh()
  s.money = 100
  s.tea = 3000
  s.teaDate = 360
  s.slots[1] = cup()
  Object.assign(s.kitchen.pot, { stage: 'boiling', end: 12, stirs: 3, left: 6 })
  return s
}
test('计件器只看接入后的时间，过量溢出、煮完后出茶不进并行时间', () => {
  for (const frame of [0.05, 22]) {
    let s = setup()
    tick(s, 14)
    assert.ok(!s.ledger.machineLog)
    act(s, '计件器', 0)
    s.slots[1].tea = 420
    act(s, '茶阀', 0)
    tick(s, 0.5)
    s = restore(JSON.parse(JSON.stringify(s)))
    let left = 22
    while (left > 1e-8) {
      const dt = Math.min(frame, left)
      tick(s, dt)
      left -= dt
    }
    const p = s.ledger.machineLog.pot
    near(p.from, 14)
    near(p.heat, 4)
    near(p.parallel, 1)
    near(p.lift, 18.5)
    assert.equal(s.slots[1].tea, 500)
    const lines = []
    printFestival(
      { limit: 60, splits: [36.5], potMarks: [{ ...p, paid: 28 }] },
      (...t) => lines.push(t),
    )
    assert.equal(lines.length, 2)
  }
})
test('焖完时截断并行计时，结块、自动提篮、过期都不多记等人时间', () => {
  for (const auto of [true, false]) {
    const s = setup()
    act(s, '计件器', 0)
    s.stirrer = s.pearlLift = auto
    s.kitchen.pot.stirs = 0
    tick(s, 17)
    act(s, '茶阀', 0)
    tick(s, 9)
    const p = s.ledger.machineLog.pot
    near(p.parallel, 1)
    near(p.lift, 0)
    assert.equal(p.motor, auto ? 6 : 0)
    assert.equal(s.kitchen.pot.stage, auto ? 'ready' : 'clumped')
  }
  const s = setup()
  act(s, '计件器', 0)
  tick(s, 400)
  near(s.ledger.machineLog.pot.lift, 240)
})
test('撤场百杯五种走法，核对全店实收、提篮、搅拌和重叠出茶', () => {
  const { s } = runFestival()
  for (const id of ['次日', '接校庆', '计件器']) act(s, id, 0)
  const rows = []
  for (const [mode, motor] of [
    ['守锅', 0],
    ['接茶', 0],
    ['奶糖', 0],
    ['奶糖', 1],
    ['奶糖', 2],
  ]) {
    const copy = structuredClone(s)
    if (motor) act(copy, '珍珠搅拌器', 0)
    if (motor === 2) act(copy, '珍珠提篮器', 0)
    const r = runFestival(copy, true, 1, false, 'manual', {
      physical: true,
      parallel: mode !== '守锅',
      mixBeforeLift: mode === '奶糖',
    })
    const d = r.s.history[0],
      run = d.strikeRun,
      p = d.machineLog.pot
    assert.equal(r.s.book.reviews[0].kind, '好评')
    assert.equal(r.pots, 14)
    assert.deepEqual(
      run.potMarks.map((m) => m.paid),
      [28, 52, 76, 100],
    )
    assert.equal(p.manual, [84, 14, 0][motor])
    assert.equal(p.manual + p.motor, 84)
    for (const [name, price] of [
      ['珍珠搅拌器', 4600],
      ['珍珠提篮器', 3200],
    ].slice(0, motor)) {
      const data = d.machineLog.rows[name]
      assert.equal(data.ends.length, 14)
      assert.equal(data.touched, 60)
      assert.equal(data.sold, 60)
      near(
        deviceCosts(d.machineLog).find((x) => x.name === name).perCup,
        price / 60,
      )
    }
    near(p.heat, 252)
    assert.equal(p.parallel > 0, mode !== '守锅')
    if (motor === 2) near(p.lift, 0)
    const lines = []
    printFestival(run, (...t) => lines.push(t.join(' ')))
    assert.ok(lines.some((line) => /实收 100 杯.*煮焖 144.0 秒/.test(line)))
    rows.push({ mode, motor, d, t: run.splits[3], actions: r.work.actions })
  }
  assert.ok(rows[2].t < rows[1].t && rows[1].t < rows[0].t)
  assert.equal(rows[2].actions - rows[4].actions, 84)
  const lines = []
  showMachineLog(
    [rows[0].d, {}, rows[4].d],
    () => {},
    (...t) => lines.push(t.join(' ')),
  )
  assert.ok(lines.some((l) => /手动 84 次 · 自动 84 次/.test(l)))
})

test('落勺读档后才记入杯，双份计一杯，装表前做完的锅不追记', () => {
  for (const late of [false, true]) {
    let s = setup()
    s.stirrer = s.pearlLift = true
    s.kitchen.pot.stirs = 0
    if (!late) act(s, '计件器', 0)
    tick(s, 22)
    if (late) act(s, '计件器', 0)
    act(s, '取杯', 1)
    for (let i = 0; i < 2; i++) {
      act(s, '珍珠锅', 0)
      act(s, '手中落珠', 0)
      tick(s, 0.3)
      s = restore(JSON.parse(JSON.stringify(s)))
      assert.equal(s.ledger.machineLog.rows.珍珠提篮器.touched, late ? 0 : i)
      tick(s, 0.12)
    }
    assert.equal(s.hands[1].pearls, 2)
    const log = s.ledger.machineLog
    for (const data of Object.values(log.rows)) {
      assert.equal(data.ends?.length ?? 0, late ? 0 : 1)
      assert.equal(data.touched, late ? 0 : 1)
      assert.equal(data.sold, 0)
    }
    assert.equal(log.sold, 0)
  }
})
test('整锅过期，周账保留锅次，不虚增杯数', () => {
  const s = setup()
  s.stirrer = s.pearlLift = true
  act(s, '计件器', 0)
  tick(s, 260)
  act(s, '清锅', 0)
  assert.equal(s.ledger.wastePearls, 6)
  const lines = []
  showMachineLog(
    [s.ledger, {}],
    () => {},
    (...args) => lines.push(args.join(' ')),
  )
  assert.ok(lines.some((l) => l.includes('珍珠提篮器 · 1天 · 1 锅 0 / 0')))
})

test('同台旧盒和新锅按各自的加工记录计件', () => {
  const s = setup()
  s.stirrer = s.pearlLift = true
  tick(s, 22)
  act(s, '珍珠盒', 0)
  tick(s, 1)
  assert.equal(s.kitchen.tray.left, 1)
  act(s, '计件器', 0)
  s.kitchen.pot = { stage: 'boiling', end: s.time + 12, stirs: 0, left: 6 }
  tick(s, 22)
  act(s, '取杯', 1)
  act(s, '珍珠盒', 1)
  assert.equal(s.hands[1].pearls, 1)
  assert.equal(s.hands[1].trace, undefined)
  act(s, '珍珠锅', 1)
  assert.equal(s.hands[1].pearls, 2)
  assert.deepEqual(s.hands[1].trace.devices, ['珍珠搅拌器', '珍珠提篮器'])
})
