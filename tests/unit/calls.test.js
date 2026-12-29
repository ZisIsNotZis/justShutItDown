import test from 'node:test'
import assert from 'node:assert/strict'
import { career } from '../../tools/sim/simulate-career.mjs'
import { next } from '../../tools/sim/simulate-office.mjs'
import { act, restore } from '../../src/shop.js'
import { post, settle } from '../../src/day.js'
function finale() {
  const { s } = career()
  act(s, '次日', 0)
  return s
}
test('小叶连续复购到两次百杯，四次胜出留底，旧单滚出仍能回看且不重发奖金', () => {
  const s = finale()
  assert.equal(s.wins, 4)
  assert.deepEqual(
    Object.values(s.calls.rounds).map((c) => c.day),
    [4, 5, 6, 7],
  )
  assert.equal(s.calls.rounds[3].quote, s.history[0].quote)
  assert.deepEqual(s.calls.clean, { day: 6, cups: 100 })
  assert.equal(s.calls.best.net, 54920)
  const calls = structuredClone(s.calls)
  for (let i = 0; i < 31; i++) next(s)
  assert.equal(s.history.length, 30)
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s))).calls, calls)
  assert.ok(s.history.every((d) => !d.flows.赌约奖金))
})
test('旧档只补有凭据的连麦，漏单不刷新无退单纪录，破纪录不重复发奖', () => {
  const s = finale()
  delete s.calls
  s.history.length = 1
  restore(s)
  assert.equal(s.calls.from, 7)
  assert.deepEqual(Object.keys(s.calls.rounds), ['3'])
  for (const missed of [1, 0]) {
    s.ledger.opened = 0
    s.ledger.missed = missed
    s.served = 101
    post(s, '售茶', 70700)
    settle(s)
    assert.equal(s.calls.clean.cups, missed ? 100 : 101)
    assert.equal(s.history[0].flows.赌约奖金, undefined)
    act(s, '次日', 0)
  }
  assert.match(s.history[0].quote, /第7天，100杯。今天101杯/)
})
test('七日同款同量，按签自停与双手交错分开比较，设备和奖金不计入经营净现金', () => {
  for (const pace of [0.35, 0.5, 0.8]) {
    const manual = career({ pace, auto: false })
    const idle = career({ pace, overlap: false })
    const parallel = career({ pace })
    for (const { s, days } of [manual, idle, parallel]) {
      assert.deepEqual(
        days.map((d) => d.cups),
        [1, 1, 1, 5, 30, 100, 100],
      )
      assert.deepEqual(
        days.map((d) => d.won),
        [0, 0, 0, 1, 2, 3, 4],
      )
      assert.equal(
        s.history.reduce((n, d) => n + d.cups, 0),
        238,
      )
      assert.ok(
        s.history.every(
          (d) => !d.errors && !d.missed && !d.spilled && !d.credit,
        ),
      )
      assert.equal(s.history[0].net, 54920)
    }
    assert.equal(parallel.s.valveStop.seq, 200)
    assert.equal(parallel.s.money, idle.s.money)
    assert.equal(parallel.s.money + 50, manual.s.money)
    const times = [manual, idle, parallel].map((r) => r.days.at(-1).seconds)
    assert.ok(times[0] > times[1] && times[1] > times[2])
    console.log('主要操作间隔', pace, '手动 / 定量 / 定量双手', times)
  }
})
