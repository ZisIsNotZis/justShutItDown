import test from 'node:test'
import assert from 'node:assert/strict'
import { countAtFirstSlip, saveFirstSlip } from '../../src/first-slip.js'
import { career } from '../../tools/sim/simulate-career.mjs'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { earned, open, serve, next } from '../../tools/sim/simulate-office.mjs'

test('第一张小票只认成功交付，退杯不算，刷新后结账仍保留', () => {
  let s = fresh()
  open(s)
  s.hands[0] = { tea: 300, lid: true, fruit: true, hits: 4 }
  act(s, '标签机', 0)
  act(s, '出餐', 0)
  assert.equal(s.served, 0)
  assert.equal(s.ledger.firstSlip, undefined)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  tick(s, 2)
  serve(s)
  assert.equal(s.served, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '打烊', 0)
  assert.equal(s.calls.firstSlip.at, 19)
  assert.equal(s.calls.firstSlip.drink, '西瓜茉莉')
})
test('原始回单滚出后仍能回看首笔和第四天的早班纪录，不改变赌约奖金', () => {
  const { s } = career({ firstPace: 2 })
  assert.equal(s.history[0].byFirstSlip, 1)
  assert.equal(s.history[0].cups, 100)
  assert.equal(s.calls.morningBest.day, 4)
  assert.equal(s.calls.morningBest.count, 3)
  assert.equal(s.calls.rounds[0].bonus, 1200)
  assert.equal(s.calls.firstSlip.at.toFixed(1), '54.9')
  const log = structuredClone(s.calls)
  act(s, '次日', 0)
  for (let i = 0; i < 31; i++) next(s)
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))).calls, log)
})
test('首批多杯按整笔计数，压线交付算，迟到不算，旧档中途不猜开早时间', () => {
  const s = {
    ledger: { opened: 4 },
    day: 12,
    repeat: 60,
    served: 2,
    time: 55,
    calls: {},
  }
  countAtFirstSlip(s, '客', '茶', 2)
  assert.equal(s.ledger.firstSlip, undefined)
  s.served = 0
  countAtFirstSlip(s, '客', '茶', 3)
  saveFirstSlip(s.calls, s.ledger)
  assert.equal(s.calls.firstSlip.resumed, true)
  s.day++
  s.ledger = { opened: 12 }
  countAtFirstSlip(s, '客', '茶', 4)
  s.time += 0.001
  countAtFirstSlip(s, '客', '茶', 1)
  assert.equal(s.ledger.byFirstSlip, 4)
  const report = { ...s.ledger, day: 13, net: 10 }
  for (const flag of [
    { errors: 1 },
    { spilled: 1 },
    { missed: 1 },
    { net: 0 },
    { reputation: { 卫生: 1 } },
    { byFirstSlip: 3 },
  ]) {
    saveFirstSlip(s.calls, { ...report, ...flag })
    assert.equal(s.calls.morningBest, undefined)
  }
  saveFirstSlip(s.calls, report)
  saveFirstSlip(s.calls, { ...report, day: 14 })
  assert.equal(s.calls.morningBest.day, 13)
})

test('旧门店收了五杯备料款也要等首杯交付才开始留票', () => {
  const s = earned(3)
  delete s.calls.firstSlip
  open(s)
  act(s, '收备料款' + s.book.queue[0].id, 0)
  assert.equal(s.ledger.advance.received, 1000)
  assert.equal(s.ledger.firstSlip, undefined)
  tick(s, 1)
  serve(s)
  assert.equal(s.ledger.firstSlip.at, 18)
  assert.equal(s.ledger.firstSlip.resumed, true)
  assert.equal(s.ledger.firstSlip.count, 1)
})
