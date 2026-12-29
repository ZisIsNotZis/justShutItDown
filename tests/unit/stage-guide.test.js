import { room, command } from '../../src/coop.js'
import { stackIntent } from '../../src/prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { festivalMorning } from '../../tools/sim/simulate-festival.mjs'
import { startShift, reload } from '../../tools/sim/simulate-sports.mjs'
import { guide, focusTicket } from '../../src/guide.js'
import { act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { readyStrip } from '../../src/labels.js'

function setup() {
  const s = festivalMorning()
  startShift(s)
  s.tea = 3000
  s.teaDate = 345
  act(s, '订干珠', 0)
  act(s, '订奶', 0)
  return s
}
function target(s, row = 'right') {
  return guide(s, undefined, undefined, false, true, row)[0]
}
test('校庆五连杯两排都能中途读档，先落杯再贴签，交接不重复扣杯材', () => {
  for (const row of ['left', 'right']) {
    let s = setup()
    const start = row === 'left' ? 3 : 8
    assert.equal(guide(s)[0], '取杯')
    assert.equal(target(s, row), '五连杯')
    act(s, '五连杯', 0)
    assert.equal(target(s, row), '标签机')
    act(s, '标签机', 1)
    for (let i = 0; i < 5; i++) {
      assert.equal(target(s, row), start + i)
      act(s, start + i, 0)
      if (i === 2 || i === 4) s = reload(s)
      assert.equal(target(s, row), start + i)
      act(s, start + i, 1)
    }
    assert.deepEqual(
      s.slots.slice(start, start + 5).map((c) => c.label.n),
      [1, 2, 3, 4, 5],
    )
    assert.equal(s.ledger.flows.杯材, -150)
    assert.equal(s.printer.roll.length, 95)
    assert.equal(focusTicket(s).n, 1)
    assert.equal(target(s, row), start)
  }
})
test('右排被占、未印齐或补签优先时，回到单杯，不挤占夹具或拿走其他签', () => {
  const s = setup()
  s.slots[10] = { ...cup(), tea: 600 }
  assert.equal(target(s), '取杯')
  assert.equal(target(s, 'left'), '五连杯')
  s.slots[10] = null
  s.shaker = { jobs: { 10: {} } }
  assert.equal(target(s), '取杯')
  delete s.shaker
  s.time = 0.7
  assert.equal(readyStrip(s).length, 4)
  assert.equal(target(s), '取杯')
  s.time = 5
  s.book.queue[0].remakes = { 2: true }
  assert.deepEqual(
    readyStrip(s).map((l) => l.n),
    [2],
  )
  assert.equal(target(s), '取杯')
})

test('先撕签再拿杯，中途跳垫只回补空位，单杯模式允许退签', () => {
  const s = setup()
  act(s, '标签机', 0)
  assert.equal(guide(s)[0], '取杯')
  const before = s.hands[0].strip.map((l) => l.n)
  act(s, '标签机', 0)
  assert.equal(s.hands[0], null)
  act(s, '标签机', 0)
  assert.deepEqual(
    s.hands[0].strip.map((l) => l.n),
    before,
  )
  assert.equal(target(s), '五连杯')
  act(s, '五连杯', 1)
  for (const i of [8, 10, 11, 12]) {
    act(s, i, 1)
    act(s, i, 0)
  }
  assert.equal(target(s), 9)
  act(s, 9, 1)
  assert.equal(target(s), 9)
  act(s, 9, 0)
  assert.deepEqual(
    s.slots.slice(8, 13).map((c) => c.label.n),
    [1, 5, 2, 3, 4],
  )
  assert.deepEqual(s.hands, [null, null])
})
test('五个贴签空杯仍然需要原料，临近末排时提前订货', () => {
  const s = setup()
  s.printer.roll = s.printer.roll.slice(-5)
  s.time = 22
  s.dry.eta = null
  act(s, '五连杯', 0)
  act(s, '标签机', 1)
  for (let i = 8; i <= 12; i++) {
    act(s, i, 0)
    act(s, i, 1)
  }
  assert.equal(s.printer.roll.length, 0)
  assert.equal(target(s), '订干珠')
})

import { fruitRow } from '../../src/stage-guide.js'
import { rush } from '../../tools/sim/simulate-guided-rush.mjs'
test('备瓜不足、临期、占垫或异单不带整盆，端盆中断后从缺瓜的杯子续扫', () => {
  let s
  rush(
    30,
    'single',
    0.3,
    false,
    undefined,
    false,
    undefined,
    false,
    undefined,
    {
      stage: 'left',
      observe(state, id) {
        if (!s && id === '瓜盆') s = structuredClone(state)
      },
    },
  )
  const row = () => fruitRow(s, s.book.queue[0], 'left')?.[0]
  assert.equal(row(), '瓜盆')
  const until = s.fruitDates[0]
  s.fruitDates[0] = s.time + 120
  assert.equal(row(), undefined)
  s.fruitDates[0] = until
  s.melon = 4
  assert.equal(row(), undefined)
  s.melon = 5
  s.slots[5].label.void = true
  assert.equal(row(), undefined)
  delete s.slots[5].label.void
  act(s, '瓜盆', 1)
  act(s, 3, 1)
  act(s, 5, 1)
  s = reload(s)
  assert.equal(row(), 4)
  act(s, 4, 1)
  assert.equal(row(), 6)
  assert.equal(s.hands[1].count, 2)
})

test('尾单两到四杯先撕签，整包与散杯混用只扣实取数，中途归还或读档都不漏账', () => {
  for (const n of [2, 3, 4])
    for (const side of ['left', 'right']) {
      let s = setup()
      const o = s.book.queue[0]
      o.left = n
      o.items = null
      o.drink = 'jasmine'
      s.printer.roll = s.printer.roll
        .slice(-n)
        .map((l) => ({ ...l, drink: 'jasmine', sugar: 0 }))
      s.time = 22
      s.cupStock = 1
      s.looseCups = { left: n - 1 }
      const start = side === 'left' ? 3 : 8
      const cash = s.money
      assert.equal(target(s, side), '标签机')
      act(s, '标签机', 1)
      assert.equal(target(s, side), '五连杯')
      act(s, '五连杯', 0)
      assert.equal(s.hands[0].count, n)
      assert.equal(s.cupStock, 0)
      assert.equal(s.looseCups.left, 0)
      assert.equal(Math.round((cash - s.money) * 100), (n - 1) * 30)
      act(s, '五连杯', 0)
      assert.equal(s.money, cash)
      assert.equal(s.cupStock, 1)
      assert.equal(s.looseCups.left, n - 1)
      act(s, '五连杯', 0)
      for (let j = 0; j < n; j++) {
        assert.equal(target(s, side), start + j)
        act(s, start + j, 0)
        if (!j) s = reload(s)
        assert.equal(target(s, side), start + j)
        act(s, start + j, 1)
      }
      assert.deepEqual(s.hands, [null, null])
      assert.deepEqual(
        s.slots.slice(start, start + n).map((c) => c.label.n),
        Array.from({ length: n }, (_, j) => 101 - n + j),
      )
      assert.ok(!s.slots[start + n])
    }
})

test('联机货架按签取杯，重发不退杯，撤单与中途换手不多扣钱', () => {
  const s = room()
  const player = s.partner
  s.positions[1].x = -2.16
  const strip = [1, 2, 3].map((n) => ({ id: 9, n }))
  player.hands[1] = { tool: '标签', strip, count: 3 }
  const click = () => ({
    id: '五连杯',
    h: 0,
    stackCount: stackIntent(player, 0),
  })
  const before = s.money
  const old = click()
  strip.pop()
  player.hands[1].count--
  assert.match(command(s, 1, old), /变了/)
  assert.equal(s.money, before)
  const two = click()
  command(s, 1, two)
  assert.equal(player.hands[0].count, 2)
  assert.match(command(s, 1, two), /变了/)
  assert.equal(s.money, before - 0.6)
  const back = click()
  command(s, 1, back)
  assert.match(command(s, 1, back), /变了/)
  strip[0].void = true
  assert.match(command(s, 1, two), /变了/)
  assert.match(command(s, 1, click()), /废签/)
  assert.equal(s.money, before)
  assert.equal(player.hands[0], null)
})
