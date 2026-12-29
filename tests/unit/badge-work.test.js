import test from 'node:test'
import assert from 'node:assert/strict'
import { badgeShift } from '../../tools/badge-shift.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { five } from '../../tools/sim/simulate-motion.mjs'
import {
  workRows,
  workReading,
  workTip,
  showWork,
  recordWork,
  workArea,
  sealingCounts,
} from '../../src/badge-work.js'
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, [a, b].join(' ≠ '))
function sum(bucket, key) {
  return Object.values(bucket.work.rows).reduce((n, row) => n + row[key], 0)
}
test('十二杯同单，工牌各段路相加与实际记录一致。红茶壶分工牵动回程和下一站', () => {
  const a = badgeShift(0)
  const b = badgeShift(3)
  for (const { s, result } of [a, b]) {
    const m = s.monitor.current
    assert.equal(result.sales, 9200)
    assert.equal(m.cups, 12)
    near(sum(m, 'metres'), m.metres)
    assert.ok(m.metres < result.staffWalk)
    assert.deepEqual(m.work, s.ledger.motion.work)
    for (const row of Object.values(m.work.rows))
      assert.ok(row.blocked <= row.seconds)
  }
  const old = a.s.monitor.current,
    now = b.s.monitor.current
  const rows = workRows(now, old)
  const red = rows.find((r) => r.name === '红茶壶')
  assert.ok(!red.old && red.now.metres > 6)
  assert.match(workTip(rows, now, old), /红茶壶多走/)
  assert.ok(now.metres - old.metres > red.now.metres)
  assert.equal(workReading(red.old, old), '0  /  0  /  0')
})
test('装屏前不补记。读档、留样、工牌间歇均按实际时长记一处，不重复累计', () => {
  let s = five()
  act(s, '请店员', 0)
  tick(s, 1)
  assert.equal(s.ledger.motion, undefined)
  act(s, '动线屏', 0)
  tick(s, 6.55)
  const before = sum(s.monitor.current, 'seconds')
  assert.ok(before > 6.4 && before <= 6.55)
  assert.match(act(s, '动线留样', 0), /已保留/)
  const reference = structuredClone(s.monitor.reference)
  // Worker committed to a release; no further decision during this interval.
  s.staff.next = s.time + 0.4
  tick(s, 0.12)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 0.21)
  near(sum(s.monitor.current, 'seconds'), 0.33)
  tick(s, 10)
  near(sum(s.ledger.motion, 'seconds'), before + 10.33)
  near(sum(s.monitor.current, 'seconds'), 10.33)
  assert.deepEqual(s.monitor.reference, reference)
})
test('旧档不拿未记录当零米。日结与动线分段各自标记不完整', () => {
  const s = five()
  act(s, '动线屏', 0)
  act(s, '请店员', 0)
  tick(s, 5)
  delete s.monitor.current.work
  delete s.ledger.motion.work
  const old = structuredClone(s.monitor.current)
  tick(s, 10)
  const m = s.monitor.current
  assert.equal(m.work.partial, true)
  assert.equal(workReading(undefined, old), '—')
  assert.equal(workReading(undefined, m), '—')
  assert.doesNotMatch(workTip(workRows(m, old), m, old), /路程变化/)
  const lines = []
  showWork(
    s.ledger.motion,
    (tag, text) => lines.push(text),
    () => {},
  )
  assert.match(lines[0], /续录部分/)
})
test('工牌受阻是用时的一部分，按实际占道时间归入目标工位', () => {
  const s = five()
  act(s, '请店员', 0)
  while (!s.staff.served && s.time < 15) tick(s, 0.1)
  act(s, '动线屏', 0)
  tick(s, 2, [
    { x: 1.44, z: 1.12 },
    { x: 1.99, z: 1.12 },
  ])
  const m = s.monitor.current
  near(sum(m, 'blocked'), 1.9)
  near(sum(m, 'seconds'), 1.9)
  near(sum(m, 'metres'), 0)
  assert.match(workTip(workRows(m)), /受阻最多/)
  tick(s, 25)
  near(sum(m, 'blocked'), 2)
  near(sum(m, 'seconds'), 26.9)
})

test('老工牌保留原合计，续录只算新动作，不把未记录的送压当零次', () => {
  const prior = { metres: 3, seconds: 5, blocked: 0 }
  const bucket = { work: { rows: { 6: prior } } }
  assert.equal(sealingCounts(bucket.work), '—')
  assert.equal(workReading(undefined, bucket), '—')
  recordWork(bucket, workArea({ target: '封杯', task: '封杯' }), 1, true)
  assert.equal(sealingCounts(bucket.work), '部分 1 / 0')
  assert.deepEqual(bucket.work.rows[6], { metres: 3, seconds: 5, blocked: 0 })
  const log = []
  showWork(
    bucket,
    (_, text) => log.push(text),
    (k, v) => log.push(k + v),
  )
  assert.match(log.join(' '), /旧封口合计/)
  assert.match(log.join(' '), /续录部分/)
})

test('机座送、取、等松夹和普通杯垫分别计程，借过期间仍算原任务', () => {
  const area = (task, blocked = false, head = true) =>
    workArea(
      {
        target: 11,
        task: blocked ? '借过一下！' : task,
        blockedTask: blocked ? task : undefined,
      },
      head,
    )
  for (const blocked of [true, false]) {
    assert.equal(area('上压盖机', blocked), area('上摇茶机'))
    assert.equal(area('等压盖松夹', blocked), area('再接一杯'))
    assert.notEqual(area('接杯', blocked), area('上压盖机'))
    assert.notEqual(area('接杯', blocked), area('接杯', false, false))
  }
})
