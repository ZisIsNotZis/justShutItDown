import test from 'node:test'
import assert from 'node:assert/strict'
import { room, command } from '../../src/coop.js'
import { prompt } from '../../tools/sim/simulate-pair-opening.mjs'
import { festivalMorning } from '../../tools/sim/simulate-festival.mjs'
import { startShift } from '../../tools/sim/simulate-sports.mjs'
import { rush } from '../../tools/sim/simulate-crew.mjs'
import { crewWalk } from '../../tools/crew-walk.mjs'
import { act, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'

test('双席校庆从开门到百杯交清，换出手顺序，手动和定量都能过半读档接班', () => {
  const base = festivalMorning()
  for (const auto of [false, true])
    for (const reverse of [false, true]) {
      const s = room(structuredClone(base))
      if (auto) act(s, '定量阀', 0)
      assert.equal(s.auto, auto)
      startShift(s)
      const order = s.book.queue[0]
      assert.equal(order.qty, 100)
      let deferrals = 0
      const result = rush({
        startState: s,
        walk: crewWalk(),
        linked: true,
        reverse,
        pace: reverse ? [0.65, 0.45] : [0.45, 0.45],
        restore: (state) => state.served >= 50,
        observe(state, hints) {
          if (hints.some(([, t]) => t.startsWith('搭档在接第'))) deferrals++
        },
      })
      const { s: end, log, seconds } = result
      const races = log.filter(
        ([, , id, msg]) => id === '茶阀' && /^茶阀已/.test(msg),
      )
      console.log({
        auto,
        reverse,
        seconds,
        actions: log.length,
        repeated: races.length,
        served: end.served,
      })
      assert.ok(result.reloaded)
      assert.equal(end.served, 100)
      assert.equal(end.book.queue.length, 0)
      assert.equal(end.ledger.errors, 0)
      assert.equal(end.ledger.wasteTea, 0)
      assert.ok(end.time < order.due)
      assert.equal(deferrals > 0, !auto)
      // Delayed openings can legitimately coincide once the courtesy period
      // expires. The host must reject these without switching the valve off.
      assert.deepEqual(races.filter(([, , , msg]) => !msg.includes('已开')), [])
      for (const seat of [0, 1]) assert.ok(log.some(([, a]) => a === seat))
    }
})

test('手动阀只提示开阀席看量，离岗、过线、取走杯子立即恢复双方关阀提示', () => {
  const s = room()
  s.tea = 1500
  s.teaDate = 210
  act(s, '接单开关', 0)
  tick(s, 0.3)
  for (const id of ['取杯', '标签机', 1]) act(s, id, 0)
  assert.match(command(s, 1, { id: '茶阀', h: 0 }), /开阀/)
  const read = () => prompt(s, 0, true, true)
  assert.match(read()[1], /搭档在接第/)
  assert.equal(prompt(s, 1, true, true)[0], '茶阀')
  s.positions[1].x = 3
  assert.equal(read()[0], '茶阀')
  s.positions[1].x = 0
  s.slots[1].tea = 420
  assert.equal(read()[0], '茶阀')
  s.slots[1] = null
  assert.equal(read()[0], '茶阀')
  assert.equal(command(s, 0, { id: '茶阀', h: 0 }), '关阀')
  assert.equal(s.tapSeat, undefined)
})

test('双席奶柜断货，左右手补足签杯或拆两份，保留余奶', () => {
  for (const amount of [70, 130, 260]) {
    const s = room()
    s.book.locals = 3
    act(s, '下架melon', 0)
    act(s, '接单开关', 0)
    tick(s, 26.6)
    act(s, '接单开关', 0)
    s.dairy.shelf = []
    s.slots[3] = { ...cup(), milk: amount, until: 260 }
    if (amount < 260) {
      act(s, '取杯', 0)
      act(s, '标签机', 0)
      if (amount === 70) Object.assign(s.hands[0], { milk: 60, until: 220 })
      else act(s, 4, 0)
    }
    rush({ startState: s, linked: true, walk: crewWalk(), pace: [0.45, 0.45] })
    assert.equal(s.served, 1)
    assert.equal(s.ledger.milkFlow.sent, 130)
    assert.equal(s.ledger.wasteMilk || 0, 0)
    assert.equal(s.dairy.eta, null)
    if (amount === 260)
      assert.ok(
        [...s.hands, ...s.partner.hands, ...s.slots].some(
          (c) => c?.milk === 130,
        ),
      )
  }
})
