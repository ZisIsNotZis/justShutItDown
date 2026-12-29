import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { financed } from '../../tools/sim/simulate-finance.mjs'
import { shiftRoster, recordRoster, rehireHint } from '../../src/roster.js'

test('同一份收班档，沿用上班分工与重新安排各自收费，双人重复续聘不暂停', () => {
  const { s } = financed(false)
  assert.equal(s.ledger.roster.staff.outputs[0].tasks.iceMoved, 104)
  assert.equal(s.ledger.roster.prepper.outputs[0].tasks.received, 10)
  act(s, '次日', 0)
  const t = room(structuredClone(s))
  for (const seat of [0, 1]) {
    t.positions[seat].x = 1.4
    command(t, seat, { id: '请店员', h: 1 })
    t.positions[seat].x = -4
    command(t, seat, { id: '请备料员', h: 1 })
  }
  assert.equal(t.ledger.flows.工资, -4800)
  assert.ok(
    t.staff.active &&
      t.staff.forecastIce &&
      t.prepper.active &&
      t.prepper.receive,
  )
  for (const id of ['请店员', '请备料员']) act(s, id, 0)
  assert.ok(!s.staff.refill && !s.prepper.receive)
  assert.equal(s.money, t.money)
})
test('交接只带职责，代订明确展示，缺钱不发薪，暂停与旧计数不继承', () => {
  const s = fresh()
  s.money = 120
  for (const [id, h = 0] of [
    ['请店员'],
    ['接杯区域'],
    ['店员装袋', 1],
    ['店员奶糖', 1],
    ['请备料员'],
    ['店员备瓜'],
    ['店员管茶', 1],
    ['店员补杯', 1],
    ['店员订奶'],
    ['等客擦台'],
    ['请备料员'],
  ])
    act(s, id, h)
  s.staff.served = 12
  s.prepper.cupLoads = 5
  recordRoster(s)
  const next = fresh()
  next.history = [{ day: 2 }, { day: 1, roster: s.ledger.roster }]
  next.day = 3
  assert.match(rehireHint(next, 'prepper'), /第 1 天.*代订茶、代订杯.*收奶/)
  act(next, '请备料员', 1)
  assert.ok(
    next.prepper.active &&
      !next.prepper.fruitPrep &&
      next.prepper.milkOrders &&
      next.prepper.milkDuty &&
      next.prepper.cupOrders &&
      next.prepper.idleWipe &&
      next.prepper.teaSupply,
  )
  assert.equal(next.prepper.cupLoads, undefined)
  assert.deepEqual(next.prepper.hands, [null, null])
  assert.match(act(next, '请店员', 1), /现金不够/)
  assert.equal(next.money, 6)
  next.money += 20
  act(next, '请店员', 1)
  assert.equal(next.staff.served, 0)
  assert.ok(
    next.staff.openCartons &&
      next.staff.earlyBag &&
      next.staff.assignment === 1,
  )
  assert.equal(
    restore(JSON.parse(JSON.stringify(next))).ledger.flows.工资,
    -4800,
  )
})

test('当班单能看出停接后手上仍有活，收班只存分工，返聘不会把人留在休息中', () => {
  const s = fresh()
  s.money = 100
  act(s, '请店员', 0)
  act(s, '店员装袋', 0)
  s.staff.hands[0] = { tool: '打包袋' }
  act(s, '请店员', 0)
  const paused = shiftRoster(s, true)
  assert.match(paused.staff.status, /已停接/)
  s.staff.hands[0] = null
  assert.equal(shiftRoster(s, true).staff.status, '已暂停')
  assert.match(paused.staff.status, /已停接/)
  recordRoster(s)
  assert.ok(!('status' in s.ledger.roster.staff))
  s.history.unshift({ day: s.day, roster: s.ledger.roster })
  s.day++
  delete s.staff
  act(s, '请店员', 1)
  assert.ok(s.staff.active && s.staff.bagging)
  assert.equal(s.staff.hands[0], null)
})

import { hiringSlips, jobChoices, previousJob } from '../../src/roster.js'
function splitShift() {
  const s = room()
  s.day = 5
  s.money = 100
  s.history = [
    {
      day: 4,
      roster: {
        staff: { assignment: 0, hiredFrom: 3 },
        prepper: { fruitPrep: true },
      },
    },
    {
      day: 3,
      roster: {
        staff: { assignment: 0 },
        prepper: { fruitPrep: true, teaDuty: true },
      },
    },
    {
      day: 2,
      roster: {
        staff: { assignment: 2, bagging: true, active: false, hands: [{}] },
        prepper: { teaDuty: true, teaSupply: true },
      },
    },
    { day: 1, roster: { staff: { assignment: 4, bagging: true } } },
  ]
  return s
}
test('近三十班按今天能用的分工去重，两个席位、两块牌分别选，隔天回到最近班', () => {
  const s = splitShift()
  const snapshot = structuredClone(s)
  const a = hiringSlips(),
    b = hiringSlips()
  assert.deepEqual(
    jobChoices(s, 'staff').map((d) => d.day),
    [4, 2],
  )
  a.turn(s, 'staff', -100)
  a.turn(s, 'prepper', 100)
  b.turn(s, 'prepper', -100)
  assert.equal(a.selected(s, 'staff'), 2)
  assert.equal(a.selected(s, 'prepper'), 3)
  assert.equal(b.selected(s, 'staff'), undefined)
  assert.equal(b.selected(s, 'prepper'), 2)
  assert.deepEqual(s, snapshot)
  s.day++
  assert.equal(a.selected(s, 'staff'), undefined)
  assert.equal(a.selected(s, 'prepper'), undefined)
})
test('主机按选中日期查旧单，拒绝已过期的班单和重复雇佣，不继承休息或手上物品', () => {
  const s = splitShift()
  s.positions[1].x = 1.4
  const hire = (rosterDay) => command(s, 1, { id: '请店员', h: 1, rosterDay })
  assert.match(hire(99), /重新选/)
  assert.equal(s.money, 100)
  assert.match(hire(2), /第 2 天/)
  assert.match(hire(4), /已经/)
  assert.equal(s.staff.assignment, 2)
  assert.ok(s.staff.bagging && s.staff.active)
  assert.deepEqual(s.staff.hands, [null, null])
  assert.equal(s.ledger.flows.工资, -2400)
  act(s, '店员装袋', 0)
  recordRoster(s)
  assert.equal(s.ledger.roster.staff.hiredFrom, 2)
  assert.ok(!s.ledger.roster.staff.bagging)
  s.history.unshift({ day: 5, roster: s.ledger.roster })
  assert.equal(previousJob(s, 'staff').plan.hiredFrom, undefined)
})
test('小禾接手已有送瓜路线，预览、代订权限和实际派工一致', () => {
  const s = splitShift()
  act(s, '请店员', 0)
  act(s, '店员补瓜', 0)
  assert.ok(s.staff.fruitRunner)
  assert.match(rehireHint(s, 'prepper', 2), /代订茶.*送瓜/)
  s.positions[1].x = -4
  command(s, 1, { id: '请备料员', h: 1, rosterDay: 2 })
  assert.ok(s.prepper.fruitRunner && s.prepper.teaSupply && s.prepper.teaDuty)
  assert.ok(!s.staff.fruitRunner && !s.prepper.fruitPrep)
  assert.equal(s.money, 52)
})

import { five } from '../../tools/sim/simulate-motion.mjs'
import { tick } from '../../src/shop.js'
import { recordOutput, showRoster } from '../../src/roster.js'
test('交杯当时记分工，跨存档同岗合计，收班换排不冒领，联机找回途中分工', () => {
  let s = five()
  act(s, '请店员', 0)
  for (let i = 0; i < 400 && s.staff.served < 2; i++) tick(s, 0.1)
  assert.equal(s.staff.served, 2)
  act(s, '店员补冰', 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  for (let i = 0; i < 400 && s.staff.served < 4; i++) tick(s, 0.1)
  act(s, '店员补冰', 1)
  tick(s, 20)
  act(s, '接杯区域', 0)
  recordRoster(s)
  const next = room()
  next.day = 2
  next.history = [s.ledger]
  s.ledger.day = 1
  s.ledger.staffCups = 5
  const options = jobChoices(next, 'staff')
  assert.deepEqual(
    options.map((o) => o.row.a),
    [0, 3, 2],
  )
  assert.match(rehireHint(next, 'staff'), /左排.*\n.*直交 0/)
  const lines = []
  showRoster(s.ledger.roster, (_, line) => lines.push(line))
  assert.match(lines.join(' '), /完成时.*直交 2/)
  next.positions[1].x = 1.4
  const hire = (rosterDay) =>
    command(next, 1, { id: '请店员', h: 1, rosterDay })
  assert.match(hire('1/prepper/0'), /重新选/)
  assert.match(hire(options[1].ticket), /右排/)
  assert.ok(next.staff.fromOutput && !next.staff.outputs)
  assert.equal(next.staff.served, 0)
})
test('小禾按上板、送出时记实，旧档缺明细标全班', () => {
  const s = fresh()
  s.money = 90
  act(s, '请备料员', 0)
  recordOutput(s.prepper, 'prepper', 2, 0)
  s.prepper.fruitRunner = true
  recordOutput(s.prepper, 'prepper', 0, 5)
  recordRoster(s)
  const next = fresh()
  next.history = [{ day: 1, roster: s.ledger.roster }]
  const [, old] = jobChoices(next, 'prepper')
  assert.match(
    rehireHint(next, 'prepper', old.ticket),
    /途中.*\n.*上板 2 颗 · 送瓜 0/,
  )
  assert.match(rehireHint(next, 'prepper'), /上板 0 颗 · 送瓜 5/)
  assert.match(rehireHint(splitShift(), 'staff'), /全班/)
  s.prepper.fruitLoaded = 7
  s.prepper.fruitMoved = 5
  recordRoster(s)
  next.history[0].roster = s.ledger.roster
  assert.match(rehireHint(next, 'prepper', old.ticket), /部分记录 上板 2/)
})
