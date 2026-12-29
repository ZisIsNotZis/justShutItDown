import test from 'node:test'
import assert from 'node:assert/strict'
import { scoreCentury, chase } from '../../src/century.js'
import { career } from '../../tools/sim/simulate-career.mjs'
test('年会收款分段留档，首胜台词保留，旧纪录独立', () => {
  const { s } = career()
  const [today, last] = s.history
  assert.match(today.quote, /百杯这局我认输/)
  assert.deepEqual(today.century.previous.splits, last.century.splits)
  assert.equal(s.calls.centuries.单人.day, today.day)
  assert.match(
    chase(
      { ...s, ledger: { century: { splits: [250] } } },
      { admin: true, qty: 100 },
    ),
    /50杯纪录.*快/,
  )
})
test('人员分组，收尾失误、亏损、未完成不挤掉原纪录', () => {
  const log = {}
  const report = (crew = '单人', t = 100) => ({
    day: 1,
    net: 1,
    century: { crew, splits: [10, 20, 30, t] },
  })
  scoreCentury(log, report())
  for (const bad of [
    { errors: 1 },
    { missed: 1 },
    { spilled: 10 },
    { net: 0 },
    { reputation: { 卫生: 1 } },
  ]) {
    const d = { ...report('单人', 90), ...bad }
    scoreCentury(log, d)
    assert.ok(d.century.reason)
  }
  scoreCentury(log, report('联机', 85))
  scoreCentury(log, { century: { crew: '单人', splits: [1] } })
  assert.equal(log.centuries.单人.splits[3], 100)
  assert.equal(log.centuries.联机.splits[3], 85)
})

test('校庆以核款跨过整段时记时，兼容中途接回的旧班', async () => {
  const { markPayment, printFestival } = await import('../../src/century.js')
  const s = { time: 500, ledger: {} }
  const o = {
    qty: 100,
    event: '校庆',
    pickupAt: 60,
    due: 2860,
    id: 14,
    left: 76,
  }
  assert.match(chase(s, o), /1660 秒/)
  markPayment(s, o, 24, 4)
  assert.equal(s.ledger.festivalRun.splits.length, 0)
  markPayment(s, o, 28, 4)
  assert.equal(s.ledger.festivalRun.splits[0], 500)
  s.time = 2160
  markPayment(s, o, 100, 4)
  const lines = []
  printFestival(JSON.parse(JSON.stringify(s.ledger.festivalRun)), (k, v) =>
    lines.push([k, v]),
  )
  assert.equal(lines.length, 3)
  assert.equal(lines[0][1], '正好压线')
  assert.equal(lines[2][1], '前段无记录')
})

test('梁叔按两单实际末杯收款判定，不以总杯数、年会旧榜或四舍五入代替', () => {
  const base = {
    day: 7,
    net: 1,
    century: { timely: true, crew: '单人', splits: [100, 200, 300, 400] },
    festivalRun: { id: 14, limit: 2160, splits: [800, 1100, 1400, 2160] },
    groups: { 14: { paid: 100, bags: 26 } },
  }
  for (const changes of [
    { witness: {} },
    { missed: 1 },
    { errors: 1 },
    { spilled: 1 },
    { net: 0 },
    { century: { ...base.century, timely: false } },
    { festivalRun: { ...base.festivalRun, limit: 2159.999 } },
    { groups: {} },
  ]) {
    const log = {}
    scoreCentury(log, structuredClone({ ...base, ...changes }))
    assert.equal(log.doubleWin, undefined)
  }
  const log = { centuries: { 单人: { day: 6, splits: [90, 180, 270, 360] } } }
  scoreCentury(log, structuredClone(base))
  assert.match(log.doubleWin.quote, /26袋/)
  scoreCentury(log, structuredClone({ ...base, day: 8 }))
  assert.equal(log.doubleWin.day, 7)
})

test('两种学校百杯分开追时，实际末杯、整班质量和班底共同决定纪录', async () => {
  const { scoreSchool, printFestival } = await import('../../src/century.js')
  const log = {}
  function report(day, end, crew = '单人', event = '校庆') {
    return {
      day,
      net: 100,
      opened: 0,
      groups: { 9: { paid: 100, last: { at: end } } },
      [event === '校庆' ? 'festivalRun' : 'strikeRun']: {
        id: 9,
        crew,
        event,
        limit: 1200,
        splits: [200, 500, 700, end],
      },
    }
  }
  scoreSchool(log, report(7, 1200))
  scoreSchool(log, report(8, 950, '单人', '撤场班组'))
  scoreSchool(log, report(9, 920, '联机'))
  for (const change of [
    { errors: 1 },
    { missed: 1 },
    { spilled: 1 },
    { net: 0 },
    { legacy: true },
    { reputation: { 卫生: 1 } },
    { groups: { 9: { paid: 99, last: { at: 800 } } } },
    { groups: { 9: { paid: 100, last: { at: 801 } } } },
  ])
    scoreSchool(log, { ...report(10, 800), ...change })
  const late = report(11, 1200.01)
  scoreSchool(log, late)
  assert.match(late.festivalRun.reason, /久等/)
  const broken = report(12, 890)
  delete broken.festivalRun.splits[1]
  scoreSchool(log, broken)
  assert.equal(log.schoolTimes.校庆.单人.day, 7)
  assert.equal(log.schoolTimes.撤场班组.单人.day, 8)
  assert.equal(log.schoolTimes.校庆.联机.day, 9)
  const today = report(13, 1000)
  today.festivalRun.splits[2] = 650
  const s = {
    time: 660,
    calls: log,
    ledger: { festivalRun: { id: 9, splits: [200, 500, 650] } },
  }
  const o = {
    id: 9,
    event: '校庆',
    qty: 100,
    left: 24,
    pickupAt: 60,
    due: 2860,
  }
  assert.match(chase(s, o), /第7天.*100杯 1200.0秒.*快50秒/)
  scoreSchool(log, today)
  const lines = []
  printFestival(today.festivalRun, (k, v) => lines.push(k + v))
  assert.ok(lines.some((v) => /梁叔.*快200秒.*最后一段快150秒/.test(v)))
  assert.equal(log.schoolTimes.校庆.单人.day, 13)
  today.festivalRun.splits[3] = 0
  assert.equal(log.schoolTimes.校庆.单人.splits[3], 1000)
})
