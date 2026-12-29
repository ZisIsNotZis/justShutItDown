import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore, tick, act } from '../../src/shop.js'
import { post } from '../../src/day.js'
import { afterStock, labor, laborLines } from '../../src/labor.js'
import { liveAccount } from '../../src/live-account.js'
import { closeReply } from '../../src/close-call.js'
import { earnBooking } from '../../tools/sim/simulate-regular.mjs'

test('开早两席合算，读档后单人留店，打烊暂停，隔天从零记', () => {
  const s = fresh()
  tick(s, 60, [], true)
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(t, 120)
  act(t, '打烊', 0)
  tick(t, 600, [], true)
  assert.deepEqual(labor(t.history), {
    elapsed: 180,
    paired: 60,
    hours: 2,
    cash: -400,
    rate: 0,
  })
  act(t, '次日', 0)
  assert.equal(t.ledger.pairedTime, 0)
})
test('周账用整周净额除合计人时，短班不外推，旧档不猜', () => {
  const d = { closed: 60, pairedTime: 0, cups: 2, net: -300 }
  assert.equal(labor([d]).cash, undefined)
  assert.deepEqual(
    labor([d, { closed: 240, pairedTime: 60, cups: 10, net: 1500 }]),
    { elapsed: 300, paired: 60, hours: 3, rate: 4, cash: 400 },
  )
  assert.equal(labor([d, { ...d, pairedTime: undefined }]), undefined)
  assert.equal(labor([{ ...d, legacy: true }]), undefined)
})
test('熬足八小时只留下三块，梁叔会追问双人工钱，不代扣', () => {
  const s = fresh()
  tick(s, 960, [], true)
  s.served = 2
  post(s, '售茶', 1100)
  act(s, '打烊', 0)
  assert.match(s.history[0].quote, /3.00块。你俩怎么分/)
  assert.equal(s.history[0].net, 300)
})

test('整包杯跨日，净现金与耗用结余反向时连麦分清进货和用货，赌约仍按现金', () => {
  const s = fresh()
  act(s, '订杯', 0)
  tick(s, 120)
  post(s, '售茶', 900)
  s.served = 3
  assert.equal(afterStock([liveAccount(s)]).perHour, 100)
  act(s, '打烊', 0)
  assert.equal(s.wins, 0)
  assert.match(s.history[0].quote, /按出库算还剩1.00/)
  assert.match(closeReply(s, 2)[2], /少了 ¥5.30.*按耗用 ¥1.00/)
  for (const id of ['次日', '收杯', '取杯', '取杯', 3]) act(s, id, 0)
  tick(s, 120, [], true)
  assert.equal(liveAccount(s).packaging.cups.used, 0)
  s.slots[3] = null // The simulated sale below takes this cup off the pad.
  post(s, '售茶', 810)
  s.served = 1
  const live = afterStock([liveAccount(s)])
  assert.equal(live.total, -11)
  assert.equal(live.perCup, -11)
  act(s, '打烊', 0)
  assert.match(s.history[0].quote, /现金多了0.10.*还差0.11/)
  assert.deepEqual(afterStock([s.history[0]]), live)
  assert.deepEqual(afterStock(restore(JSON.parse(JSON.stringify(s))).history), {
    total: 89,
    perHour: 30,
    perCup: 22,
  })
})
test('真实三班预订按总耗用与总人时折算，旧账、断档、缺项不拼接', () => {
  const days = earnBooking().history
  assert.deepEqual(afterStock(days), { total: 4118, perHour: 613, perCup: 374 })
  assert.equal(afterStock([days[0], days[2]]), undefined)
  const prior = structuredClone(days)
  prior[1].ingredients.partial = true
  assert.equal(afterStock(prior), undefined)
  const labels = []
  laborLines(
    days,
    () => {},
    (label) => labels.push(label),
    prior,
  )
  assert.ok(labels.includes('前七天每人时'))
  assert.ok(!labels.includes('前七天按耗用每人时'))
  delete prior[1].ingredients
  assert.equal(afterStock(prior), undefined)
})
