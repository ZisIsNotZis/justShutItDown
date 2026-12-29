import test from 'node:test'
import assert from 'node:assert/strict'
import { twoHundred } from '../../tools/sim/simulate-200.mjs'
import { partyLines } from '../../src/drinks.js'
import { fresh, act, tick } from '../../src/shop.js'
import { packSave, unpackSave } from '../../src/saves.js'
import { cup } from '../../src/prep.js'

test('定量阀收尾清除累计浮点残量，但保留真实余茶', () => {
  for (const tail of [1.6e-8, 0.01]) {
    const s = fresh()
    s.tea = 300 + tail
    s.teaDate = 300
    s.auto = true
    s.slots[1] = cup()
    act(s, '茶阀', 0)
    tick(s, 4)
    assert.equal(s.slots[1].tea, 300)
    if (tail < 1e-7) assert.equal(s.tea, 0)
    else assert.ok(Math.abs(s.tea - tail) < 1e-9)
  }
})
test('校庆分摊位查单，跳过已交摊位和中间提前交走的杯号', () => {
  const items = Array.from({ length: 100 }, (_, i) => ({
    drink: 'boba',
    sugar: 2,
    ice: true,
    extraPearls: i >= 80,
    done: i < 80 || i === 81 || i === 99,
  }))
  const lines = partyLines({ id: 3, event: '校庆', items })
  assert.equal(lines.length, 1)
  assert.match(lines[0], /第5摊.*双份珍珠.*待交 18 杯.*81、83–99 号/)
})
test('七天双百杯，站位和交替核袋影响等待，两单共五十袋闭店并赢下赌约', () => {
  for (const reach of [0, 1.2]) {
    const runs = [false, true].map((alternate) => {
      const { s, end, first, work, schoolDeadline } = twoHundred(
        reach,
        alternate,
      )
      assert.equal(s.phase, 'closed')
      assert.equal(s.day, 7)
      assert.equal(s.served, 200)
      assert.equal(s.printer.roll.length, 0)
      assert.equal(s.book.queue.length, 0)
      assert.equal(s.ledger.flows.售茶, 146000)
      assert.equal(s.ledger.errors + s.ledger.missed + s.ledger.spilled, 0)
      assert.equal(s.history[0].won, true)
      assert.match(s.history[0].quote, /认输/)
      const groups = Object.values(s.ledger.groups)
      assert.deepEqual(
        groups.map((g) => [g.paid, g.bags]),
        [
          [100, 25],
          [100, 25],
        ],
      )
      assert.equal(s.book.reviews[1].kind, '好评')
      const school = s.book.reviews[0]
      assert.equal(groups[1].last.at <= schoolDeadline, reach > 0)
      assert.equal(
        school.kind,
        groups[1].last.at <= schoolDeadline ? '好评' : '久等',
      )
      if (school.kind === '久等')
        assert.match(school.reason, /第一批到最后一批隔了 \d+ 秒/)
      const next = unpackSave(packSave(s))
      act(next, '次日', 0)
      assert.equal(next.day, 8)
      assert.equal(next.wins, 4)
      assert.equal(next.phase, 'prep')
      assert.equal(next.money, s.money)
      assert.deepEqual(next.cartons, {})
      assert.deepEqual(next.history.map(d => d.cups), [200, 124, 42, 9, 3, 2, 2])
      assert.match(next.history[0].quote, /认输/)
      return { end, walked: first + work.walked }
    })
    assert.ok(runs[1].end < runs[0].end)
    assert.ok(runs[1].walked > runs[0].walked)
  }
})
