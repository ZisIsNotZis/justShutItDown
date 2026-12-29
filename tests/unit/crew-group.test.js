import test from 'node:test'
import assert from 'node:assert/strict'
import { interrupted, runGroup, serviceDay } from '../../tools/sim/simulate-crew-group.mjs'
import { department } from '../../tools/meeting-fixture.mjs'
import { open } from '../../tools/sim/simulate-office.mjs'
import { room, asSeat } from '../../src/coop.js'
import { rush } from '../../tools/sim/simulate-crew.mjs'
import { crewWalk } from '../../tools/crew-walk.mjs'
import { prompt } from '../../tools/sim/simulate-pair-opening.mjs'
import { act, tick } from '../../src/shop.js'

for (const [days, qty, options] of [
  [3, 5, { reverse: true }],
  [4, 30, { pace: [0.55, 0.45], reverse: true }],
  [5, 100, {}],
  [
    5,
    100,
    { auto: true, maker: true, restore: (s) => s.slots[1]?.label?.n === 49 },
  ],
]) {
  test(
    '双人团单逐袋核签 ' +
      qty +
      (options.auto ? ' · 定量阀制冰与读档' : ' · 手动阀'),
    () => {
      const bags = new Map()
      function observe(s) {
        const g = Object.values(s.ledger.groups ?? {})[0]
        if (g?.last) bags.set(g.paid, g.last.numbers)
      }
      const { s, walk, reloaded, log } = runGroup(days, { ...options, observe })
      observe(s)
      assert.equal(s.served, qty)
      assert.equal(s.ledger.missed, 0)
      assert.equal(s.ledger.errors, 0)
      assert.equal(s.ledger.spilled, 0)
      assert.equal(reloaded, !!options.restore)
      assert.equal(bags.size, Math.ceil(qty / 4))
      assert.deepEqual(
        [...bags.values()].flat(),
        Array.from({ length: qty }, (_, i) => i + 1),
      )
      assert.equal(
        log.filter(([, seat, id]) => seat === 0 && id === '取杯').length,
        qty,
      )
      assert.equal(
        log.filter(([, seat, id]) => seat === 1 && id === '封杯').length,
        qty,
      )
      assert.ok(walk.metres.every((m) => m > 0))
      if (qty === 100 && !options.maker)
        assert.ok(walk.byStation[1].制冰机 < 80)
    },
  )
}
test('部门单末杯去冰，双人按签分袋', () => {
  const startState = room(department())
  open(startState)
  assert.equal(startState.book.queue[0].items[4].ice, false)
  const { s } = rush({ startState, pace: [0.45, 0.45], walk: crewWalk() })
  assert.equal(s.served, 5)
  assert.equal(s.ledger.errors, 0)
  assert.deepEqual(s.ledger.groups[4].last.numbers, [5])
})

test('末袋核单两席共用窗口时钟，退回和缺杯时撤掉倒数', () => {
  let snap
  runGroup(3, {
    observe(s) {
      if (!snap && s.served === 4 && s.bays.甲位?.cups.length === 1)
        snap = structuredClone(s)
    },
  })
  const hints = () => [0, 1].map((i) => prompt(snap, i, true, true))
  const ready = hints()
  assert.deepEqual(ready[0], ready[1])
  assert.match(ready[0][1], /甲位 核单 3秒/)
  tick(snap, 1, undefined, true)
  assert.match(hints()[1][1], /核单 2秒/)
  snap.bays.甲位.problem = '杯号不符'
  assert.match(hints()[0][1], /检查甲位/)
  assert.equal(hints()[1][0], '甲位')
  snap.bays.甲位.problem = null
  act(snap, '甲位', 0)
  assert.equal(snap.bays.甲位, null)
  for (const [, text] of hints()) assert.doesNotMatch(text, /核单 \d秒/)
})
test('尾杯复秤漏冰，只让装袋人抽杯，补冰后两席一起等核单', () => {
  let s
  runGroup(3, {
    observe(w) {
      if (!s && w.served === 4 && w.partner.hands[0]?.lid && w.bays.甲位)
        s = structuredClone(w)
    },
  })
  act(s, '取餐复秤', 0)
  s.partner.hands[0].ice = false
  const use = (id) => asSeat(s, 1, () => act(s, id, 0))
  const hints = () => [0, 1].map((i) => prompt(s, i, true, true))
  use('甲位')
  assert.deepEqual(hints()[0], [null, '等搭档检查甲位，先别补做'])
  assert.match(hints()[1][1], /5号 轻60g/)
  use('抽甲位0')
  assert.match(hints()[1][1], /揭盖/)
  use('揭盖')
  assert.match(hints()[0][1], /补好尾杯/)
  assert.equal(hints()[1][0], '制冰机')
  use('制冰机')
  use('封杯')
  use('甲位')
  for (const [, text] of hints()) assert.match(text, /甲位 核单 3秒/)
  tick(s, 3.1, undefined, true)
  assert.equal(s.served, 5)
  assert.equal(s.ledger.errors, 0)
})

for (const auto of [true, false]) {
  test(
    '年会途中插入正常冰、去冰、纯茶和鲜奶茶 · ' + (auto ? '定量' : '手动'),
    () => {
      const seen = new Map()
      const { s, log, reloaded } = interrupted({
        auto,
        reverse: !auto,
        restore: (w) => w.slots[1]?.label?.id === 8,
        observe(w, hints) {
          for (const order of w.book.queue) seen.set(order.id, order.drink)
          if (hints[0][0] === '取杯') assert.notEqual(hints[1][0], '取杯')
        },
      })
      assert.deepEqual(
        [...seen.values()],
        ['melon', 'melon', 'melon', 'jasmine', 'latte'],
      )
      assert.ok(reloaded)
      assert.equal(s.served, 104)
      assert.equal(s.ledger.missed, 0)
      assert.equal(s.ledger.errors, 0)
      assert.equal(s.ledger.groups[6].paid, 100)
      assert.equal(s.ledger.groups[6].bags, 25)
      assert.equal(
        log.filter(([, seat, id]) => seat === 0 && id === '取杯').length,
        104,
      )
      assert.equal(
        log.filter(([, seat, id]) => seat === 1 && id === '摇匀').length,
        4,
      )
      assert.equal(
        log.filter(([, seat, id]) => seat === 1 && id === '出餐').length,
        4,
      )
    },
  )
}

test('交四接一持续营业到停单，做珍珠雪线，年会半途读档，团单不丢杯', () => {
  const seen = new Set()
  const { s, log, reloaded } = serviceDay({
    auto: true,
    restore: (w) => w.slots[1]?.label?.n === 49,
    observe(w, hints) {
      seen.add(w.book.queue[0].drink)
      if (hints[0][0] === '珍珠锅') assert.notEqual(hints[1][0], '珍珠锅')
    },
  })
  assert.ok(reloaded)
  assert.ok(seen.has('pearlSnow'))
  assert.ok(log.some((x) => x[3]?.includes('沿冰缓倒')))
  assert.ok(s.time >= 1680)
  assert.equal(s.book.accepting, false)
  assert.equal(s.book.queue.length, 0)
  assert.equal(s.ledger.groups[6].paid, 100)
  assert.equal(s.ledger.groups[6].bags, 25)
  const row = s.ledger.pacing[4]
  assert.ok(row.admitted >= 20)
  assert.equal(row.admitted, row.sold)
  assert.ok(row.away > 0)
  assert.equal(s.ledger.errors + s.ledger.spilled + s.ledger.missed, 0)
})
