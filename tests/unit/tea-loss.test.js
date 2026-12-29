import { liveAccount, showLiveAccount } from '../../src/live-account.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { week } from '../../src/week.js'
import { teaBreakdown, showTeaLoss } from '../../src/tea-loss.js'
import { recordWaste } from '../../src/cup-waste.js'

test('手排到期跨档，再放高位桶，收班只报仍在桶里的茶', () => {
  let s = fresh()
  s.money = 200
  act(s, '备茶桶', 0)
  s.tea = 350
  s.teaDate = 0.15
  s.reserve.tea = 1200
  s.reserve.teaDate = 300
  tick(s, 0.1)
  act(s, '排茶', 0, 0.1)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 0.1)
  act(s, '排茶', 0, 0.1)
  act(s, '备茶下放', 0)
  tick(s, 0.5)
  const a = liveAccount(s)
  assert.equal(a.wasteTea, 350)
  assert.equal(a.tankTea, 1200)
  tick(s, 1.5)
  assert.equal(s.tea, 0)
  assert.equal(s.reserve.tea, 1200)
  tick(s, 2.5)
  assert.equal(s.tea, 1200)
  assert.equal(s.ledger.wasteTea, 350)
  const msg = act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', msg)
  const d = s.history[0]
  assert.deepEqual(teaBreakdown(d), {
    drained: 200,
    drainedExpired: 100,
    replaced: 150,
    replacedExpired: 150,
    closing: 1200,
  })
  assert.equal(d.wasteTea, 1550)
  const lines = []
  showLiveAccount(
    a,
    () => {},
    (k, v) => lines.push([k, v]),
  )
  assert.ok(
    lines.some(([k, v]) => k === '若现在收班另弃桶中茶' && v === '1200 ml'),
  )
  assert.equal(a.teaLoss.closing, undefined)
  act(s, '次日', 0)
  assert.equal(s.ledger.teaLoss, undefined)
})
test('收班分别看两桶的期限，洒茶另列，杯底和清缸各计一次', () => {
  const s = fresh()
  s.money = 200
  act(s, '备茶桶', 0)
  s.tea = 300
  s.teaDate = 30
  s.reserve.tea = 800
  s.reserve.teaDate = 1
  tick(s, 2)
  s.ledger.spilled = 70
  recordWaste(s.ledger, { tea: 20 }, {})
  recordWaste(s.ledger, { tea: 30 })
  act(s, '打烊', 0)
  const d = s.history[0]
  assert.deepEqual(teaBreakdown(d), {
    cup: 20,
    blender: 30,
    closing: 1100,
    closingExpired: 800,
  })
  assert.equal(d.wasteTea, 1150)
  assert.equal(d.spilled, 70)
})
test('跨旧档七日账按天还原已知排量，过期只作其中项，不猜旧茶去向', () => {
  const { current } = week([
    {
      day: 3,
      flows: {},
      wasteTea: 700,
      drained: 300,
      teaLoss: { drained: 200, drainedExpired: 50, closing: 400 },
      closingTea: 400,
    },
    { day: 2, flows: {}, wasteTea: 250, drained: 20, closingTea: 100 },
    { day: 1, flows: {}, wasteTea: 9.8, closingTea: 10 },
  ])
  assert.deepEqual(teaBreakdown(current), {
    drained: 320,
    drainedExpired: 50,
    closing: 509.8,
    unknown: 130,
  })
  const lines = []
  showTeaLoss(current, (k, v) => lines.push([k.trim(), v]))
  assert.deepEqual(lines, [
    ['手动排茶', '320 ml · 其中过期 50 ml'],
    ['收工余茶', '510 ml'],
    ['未分项弃茶', '130 ml'],
  ])
})
