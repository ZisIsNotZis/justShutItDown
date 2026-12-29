import { pumpRun } from '../../tools/sim/simulate-pump-rows.mjs'
import { rowMachine } from '../../src/stage-guide.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { rush } from '../../tools/sim/simulate-guided-rush.mjs'
import { career } from '../../tools/sim/simulate-career.mjs'
import { act, tick } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
test('开门前按可用瓜和现金选箱，已发货不重订', () => {
  const { s } = career({ shifts: 4 })
  act(s, '烧水机', 0)
  assert.equal(guide(s)[0], '订三箱')
  s.melon = 10
  assert.equal(guide(s)[0], '订瓜')
  s.melon = 0
  s.money = 23
  assert.equal(guide(s)[0], '订瓜')
  s.money = 7
  assert.ok(!['订瓜', '订三箱'].includes(guide(s)[0]))
  s.money = 37
  act(s, '订三箱', 0)
  assert.equal(guide(s)[0], '茶包')
})
for (const args of [
  [30],
  [100, 'single'],
  [100, 'manual'],
  [100, 'auto'],
  [100, 'single', 0.3, true],
  ...[0.3, 0.5, 0.8].map((p) => [100, 'auto', p, true]),
]) {
  test('团单中途读档后跟单交清 ' + args.join(' '), () => {
    const r = rush(...args)
    assert.equal(r.served, r.qty, JSON.stringify(r.last))
    assert.ok(r.saved && r.t < r.due)
    assert.deepEqual([r.errors, r.missed, r.spilled], [0, 0, 0])
    assert.equal(r.spent, -80 * r.qty)
    assert.equal(r.tea, -30 * r.qty)
    assert.ok((r.waits.等瓜到后门 ?? 0) * 0.12 < 18)
    assert.ok(!r.waits.等茶盒到货)
    if (r.mode === 'auto') assert.ok(r.auto >= 21000)
  })
}
test('团单先订瓜再趁等车提冰，尾单和已加冰的杯子不重复备冰', () => {
  const { s } = career({ shifts: 4 })
  for (const id of ['接单开关', '接单开关', '烧水机']) act(s, id, 0)
  tick(s, 1)
  assert.equal(guide(s)[0], '订三箱')
  act(s, '订三箱', 0)
  const o = s.book.queue[0]
  o.left = 11
  assert.notEqual(guide(s)[0], '制冰机')
  o.left = 12
  s.slots[0] = { label: { id: o.id, n: 19 }, ice: 1 }
  assert.notEqual(guide(s)[0], '制冰机')
  s.slots[0] = null
  s.ice.wash = 1
  assert.notEqual(guide(s)[0], '制冰机')
  s.ice.wash = 0
  assert.equal(guide(s)[0], '制冰机')
  act(s, '制冰机', 1)
  assert.match(guide(s)[1], /右键把桶/)
  act(s, '加冰', 1)
  assert.equal(s.ice.bin, 12)
  assert.equal(s.hands[1], null)
})
test('截单时已经出过杯也能按提示打烊', () => {
  const { s } = career({ shifts: 4 })
  s.time = 1700
  s.served = 30
  s.phase = 'service'
  assert.equal(guide(s)[0], '打烊')
})

for (const stage of ['left', 'right'])
  for (const qty of [30, 100]) {
    test(
      '团单按排贴签、扫瓜、接茶时接力，途中恢复 ' + stage + ' ' + qty,
      () => {
        const r = rush(
          qty,
          qty === 30 ? 'single' : 'auto',
          qty === 30 ? 0.3 : 0.8,
          qty === 100,
          undefined,
          false,
          undefined,
          false,
          undefined,
          { stage, sweepSeconds: 0.22 },
        )
        assert.equal(r.served, qty, JSON.stringify(r.last))
        assert.deepEqual([r.errors, r.missed, r.spilled], [0, 0, 0])
        assert.ok(r.saved && r.t < r.due)
        assert.equal(r.rows, qty / 5)
        assert.equal(r.prints, qty / 5)
        assert.equal(r.tips, qty)
        if (qty === 100) assert.ok(r.relayCups > 0)
      },
    )
  }

import { rowShift } from '../../tools/sim/simulate-row.mjs'
test('阿满的待取杯留在原排，对排能连贴，挤在同排时提示换边且不抢杯', () => {
  for (const zone of [0, 1]) {
    const left = rowShift(zone, 'left')
    const right = rowShift(zone, 'right')
    const [separate, shared] = zone ? [right, left] : [left, right]
    for (const r of [left, right])
      assert.deepEqual(
        [r.served, r.staff, r.missed, r.errors],
        [100, 100, 0, 0],
      )
    assert.equal(separate.rows, 20)
    assert.equal(separate.prints, 20)
    assert.equal(separate.overlap, false)
    assert.ok(shared.overlap && shared.prints > separate.prints)
  }
})

for (const team of [false, true])
  for (const pump of [false, true]) {
    test('百杯左排自动捣瓜、定量接茶、洗壶再联动 ' + team + ' ' + pump, () => {
      let last,
        returned = false,
        strokes = 0,
        cycles = 0,
        restarted = false
      const r = rush(
        100,
        'auto',
        0.3,
        true,
        team ? 0 : undefined,
        team,
        undefined,
        false,
        undefined,
        {
          stage: 'left',
          sweepSeconds: 0.22,
          observe(s, id) {
            if (!last) {
              s.money += 200
              act(s, '五杯锤', 0)
              if (pump) {
                act(s, '大口阀', 0)
                act(s, '联动泵', 0)
              }
            }
            last = s
            if (id === '取净壶') returned = true
            if (id === '暴锤') strokes++
            if (id === '联动泵') {
              cycles++
              if (returned) restarted = true
            }
          },
        },
      )
      assert.deepEqual(
        [r.served, r.errors, r.missed, r.spilled],
        [100, 0, 0, 0],
      )
      assert.equal(last.press.count, 400)
      assert.equal(strokes, 0)
      if (team) assert.equal(r.staff, 100)
      if (pump) {
        assert.equal(cycles, 20)
        assert.equal(r.tea, -3000)
        assert.equal(last.tea + last.reserve.tea, 0)
        assert.equal(last.jug.dock.tea, 0)
        assert.ok(restarted)
      }
    })
  }

test('排好瓜底再看壶座，差一毫升、手阀和过期残茶都不能直接开大口阀', () => {
  let row
  const result = pumpRun(100, 0.3, true, true, (s, id, line) => {
    if (!row && id === '大口阀' && line.includes('主桶够一排'))
      row = structuredClone(s)
  })
  assert.equal(result.cycles, 20)
  assert.equal(result.taps, 0)
  assert.equal(result.served, 100)
  assert.ok(row)
  const next = () =>
    rowMachine(row, row.book.queue[0], 'left', row.slots[3].label)?.[0]
  assert.equal(next(), '大口阀')
  // Isolate the main tank. The ordering route can leave fresh tea in reserve.
  row.reserve.tea = 0
  row.tea = 1499
  assert.equal(next(), '五杯锤')
  row.tea = 1500
  row.auto = false
  assert.equal(next(), '五杯锤')
  row.auto = true
  row.jug.dock.tea = 0
  row.jug.dock.until = row.time
  assert.equal(next(), '壶座')
  row.jug.dock = null
  row.jug.wash = 2
  assert.equal(next(), null)
  row.partner = { hands: [null, null] }
  assert.equal(next(), undefined)
})
