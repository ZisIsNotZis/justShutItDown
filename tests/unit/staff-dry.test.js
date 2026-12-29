import { dryPlan } from '../../src/pearl-plan.js'
import { festivalMorning, runFestival } from '../../tools/sim/simulate-festival.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { sportsMorning, runSports, startShift } from '../../tools/sim/simulate-sports.mjs'
import { dryGap } from '../../src/staff-dry.js'
import { dryCredit } from '../../src/pearl-stock.js'
import { tasks } from '../../src/hygiene.js'
import { room, command } from '../../src/coop.js'
import { recipe } from '../../src/drinks.js'
function morning() {
  const s = sportsMorning()
  for (const id of ['请备料员', '店员备瓜', '店员干珠']) act(s, id, 0)
  return s
}
test('运动会双倍珍珠整单，中途读档，员工与手动采购各两盒，无余袋', () => {
  const manual = runSports(),
    s = runSports(true, morning())
  for (const game of [s, manual]) {
    assert.equal(game.served, 24)
    assert.equal(game.ledger.flows.订干珠, -1000)
    assert.equal(game.dry.count, 0)
    assert.equal(game.dry.eta, null)
  }
  assert.equal(s.prepper.dryShelved, 8)
  assert.equal(s.ledger.caseOrders.dry, 1000)
  assert.equal(manual.ledger.caseOrders?.dry, undefined)
})
test('员工持盒读档，搭档不能买第二盒或赊货，停工退货，再接手只上架一次', () => {
  let s = morning()
  s.dry.count = s.dry.consigned = 0
  startShift(s)
  for (let i = 0; i < 320 && !s.prepper.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.prepper.hands[0]?.tool, '干珠盒')
  assert.ok(tasks(s).some((t) => t.includes('干珠盒')))
  s = room(restore(JSON.parse(JSON.stringify(s))))
  s.positions[1] = { x: 2.25, z: 2.2, yaw: Math.PI }
  const cash = s.money
  command(s, 1, { id: '订干珠', h: 1 })
  assert.equal(s.money, cash)
  s.money = 0
  assert.ok(!dryCredit(s))
  assert.match(command(s, 1, { id: '店员干珠', h: 1 }), /退回/)
  tick(s, 6)
  assert.equal(s.dry.dock, 4)
  assert.equal(s.dry.eta, 0)
  assert.equal(s.dry.count, 0)
  act(s, '店员干珠', 0)
  tick(s, 10)
  assert.equal(s.dry.count, 4)
  assert.equal(s.dry.eta, null)
  assert.equal(s.ledger.flows.订干珠, -500)
  assert.equal(s.ledger.flows.赊干珠, undefined)
})
test('代订留款，订单撤回或店主抢先订时不会跟着再扣', () => {
  for (const mode of ['撤回', '手动', '放行']) {
    const s = morning()
    s.money = 5
    act(s, '代订留款', 0)
    startShift(s)
    assert.equal(s.dry.eta, null)
    if (mode === '撤回') s.book.queue = []
    if (mode === '手动') act(s, '订干珠', 0)
    act(s, '代订留款', 1)
    tick(s, 6)
    assert.equal(s.ledger.caseOrders?.dry, mode === '放行' ? 500 : undefined)
    assert.equal(s.money, mode === '撤回' ? 5 : 0)
  }
})
test('锅、盒、转移中的一勺和取餐袋里的成品都从缺口扣除，坏杯重新计入', () => {
  const s = morning()
  startShift(s)
  const o = s.book.queue[0]
  assert.equal(dryGap(s), 24)
  s.dry.count = 6
  for (const line of o.items.slice(0, 12)) line.done = true
  o.left = 12
  Object.assign(s.kitchen.pot, { stage: 'ready', left: 3, end: s.time })
  s.kitchen.tray = { stage: 'ready', left: 1, end: s.time }
  assert.equal(dryGap(s), 2)
  act(s, '珍珠盒', 0)
  assert.ok(s.kitchen.tray.landing)
  assert.equal(dryGap(s), 2)
  tick(s, 0.6)
  act(s, '珍珠锅', 0)
  assert.equal(s.hands[0]?.tool, '珍珠勺')
  assert.equal(dryGap(s), 2)
  const n = o.items.findIndex((l) => recipe(l).pearls === 2) + 1
  const c = { label: { id: o.id, n }, pearls: 2 }
  s.bays.甲位 = { cups: [c] }
  assert.equal(dryGap(s), 0)
  c.tainted = true
  assert.equal(dryGap(s), 2)
})
test('关店前付款，隔夜到货，次日沿用分工搬入已付库存，收班只记本班上架', () => {
  let s = sportsMorning()
  for (const id of ['请备料员', '店员备瓜', '店员干珠', '订干珠']) act(s, id, 0)
  s.dry.count = s.dry.consigned = 2
  assert.equal(s.dry.eta, 18)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '次日', 0)
  act(s, '请备料员', 1)
  assert.equal(s.prepper.dryDuty, true)
  tick(s, 12)
  assert.equal(s.dry.count, 6)
  assert.equal(s.dry.consigned, 2)
  assert.equal(s.dry.eta, null)
  assert.equal(s.ledger.flows.订干珠, undefined)
  act(s, '打烊', 0)
  assert.equal(s.history[0].prepper.dryShelved, 4)
  assert.equal(s.history[1].flows.订干珠, -500)
})
test('校庆百杯实际碰撞与可达性对照，同班员工只改干珠分工，五盒二十袋，操作少十五次', () => {
  const morning = festivalMorning()
  for (const id of ['请备料员', '店员备瓜']) act(morning, id, 0)
  const [manual, staff] = [false, true].map((on) => {
    const s = structuredClone(morning)
    if (on) act(s, '店员干珠', 0)
    const result = runFestival(s, true, 1, false, 'manual', { physical: true })
    assert.equal(s.served, 100)
    assert.equal(s.ledger.flows.订干珠, -2500)
    assert.equal(s.history[0].prepper.dryShelved, on ? 20 : undefined)
    assert.equal(s.ledger.caseOrders?.dry, on ? 2500 : undefined)
    assert.equal(s.dry.count, 0)
    assert.equal(s.dry.eta, null)
    assert.equal(result.pots, 10)
    return result
  })
  assert.equal(manual.s.history[0].net, staff.s.history[0].net)
  assert.equal(manual.work.actions - staff.work.actions, 15)
  assert.ok(staff.work.walked < manual.work.walked)
  console.log(
    '手动与代订干珠',
    [manual, staff].map((r) => [
      r.end,
      r.work.walked,
      r.work.actions,
      r.s.history[0].net,
    ]),
  )
})

test('固定合算把两笔小单拼起来订干珠，扣现货、过期前来不及送的单和在途盒', () => {
  const s = sportsMorning()
  startShift(s)
  const o = s.book.queue[0]
  const item = o.items.find((l) => recipe(l).pearls === 2)
  s.money = 50
  s.dry.count = 1
  s.book.queue = [1, 2].map((id) => ({
    ...o,
    id,
    left: 1,
    qty: 1,
    items: [{ ...item }],
    due: s.time + 100,
  }))
  s.prepPage = 'orders'
  assert.equal(dryPlan(s), undefined)
  act(s, '固定合算', 0)
  assert.match(dryPlan(s)[1], /还差 1 勺/)
  s.book.queue[1].due = s.time + 18
  assert.equal(dryPlan(s), undefined)
  s.book.queue[1].due += 60
  s.kitchen.tray = { stage: 'ready', left: 1, end: s.time }
  assert.equal(dryPlan(s), undefined)
  delete s.kitchen.tray
  s.money = 5
  act(s, '代订留款', 0)
  assert.equal(dryPlan(s), undefined)
  act(s, '代订留款', 1)
  act(s, dryPlan(s)[0], 0)
  s.money = 50
  assert.equal(dryPlan(s), undefined)
  assert.equal(s.ledger.flows.订干珠, -500)
})
