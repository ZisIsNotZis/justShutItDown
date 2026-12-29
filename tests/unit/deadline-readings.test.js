import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { settle } from '../../src/day.js'
import { rush } from '../../tools/sim/simulate-party.mjs'
import { meetingBags } from '../../tools/scale-bag.mjs'
import { nearDeadline } from '../../src/deadline-readings.js'
import { liveAccount, showIntake } from '../../src/live-account.js'
function slip(log) {
  const rows = []
  showIntake(
    log,
    (_, t) => rows.push(t),
    (...row) => rows.push(row.join(' ')),
  )
  return rows.join('\n')
}
test('未装设备不留撤单读数，半途安装不追溯，多个撤单只留最近三笔明细', () => {
  let s = rush()
  tick(s, 390 - s.time)
  assert.equal(s.ledger.deadlineReadings, undefined)
  act(s, '急单先印', 0)
  assert.match(nearDeadline(s, 12), /#14.*签夹 12/)
  tick(s, 480 - s.time)
  const first = liveAccount(s)
  assert.equal(first.deadlineReadings.total, 36)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, s.book.queue[0].due - s.time)
  const log = s.ledger.deadlineReadings
  assert.deepEqual(
    log.recent.map((r) => r.id),
    [12, 16, 15],
  )
  assert.equal(log.total, 136)
  assert.equal(log.places.签夹, 136)
  assert.equal(first.deadlineReadings.total, 36)
  assert.equal(s.ledger.missed, 148)
  settle(s)
  assert.match(slip(s.history[0]), /撤单前读数 136 杯/)
})
test('只称了第四杯，整袋其他杯和普通垫均不推测。读数跨撤单和存档保留', () => {
  const s = meetingBags()
  act(s, '取餐复秤', 0)
  act(s, '甲位', 1)
  assert.equal(nearDeadline(s), '')
  tick(s, 190)
  assert.match(nearDeadline(s), /甲位待复核 1、未读到 4.*4号 轻60g.*单抽/)
  tick(s, 9)
  const after = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(nearDeadline(after), '')
  assert.match(slip(liveAccount(after)), /小叶.*4号 轻60g/)
  assert.equal(after.bays.甲位.cups[3].label.void, true)
})
test('已交、不在秤上、读数冲突和未出纸的签分别计数，不修改签序', () => {
  const s = rush(),
    o = s.book.queue[0]
  s.rushPrinter = true
  s.jug = { scales: true }
  o.handoffs = [{ numbers: [1, 2, 3, 4] }]
  o.left -= 4
  o.due = s.time + 5
  const l = s.printer.roll.filter((l) => l.id === o.id)
  s.slots[4] = { label: l[4] }
  l[5].at = s.time + 1
  l[6].void = true
  const before = JSON.stringify(s)
  const info = nearDeadline(s)
  for (const t of ['重号待核 1', '待印 1', '未读到 1', '签夹 5'])
    assert.ok(info.includes(t), info)
  assert.equal(JSON.stringify(s), before)
})

test('骑手单按袋子真实状态提示缺吸管、压封签和核袋超时，提走整袋清掉旧读数', () => {
  const s = meetingBags()
  act(s, '取餐复秤', 0)
  s.hands[1].ice = true
  act(s, '甲位', 1)
  const o = s.book.queue[0]
  o.admin = false
  o.left = o.qty = 4
  o.riderAt = s.time
  o.straws = 4
  o.sealRequired = true
  o.due = s.time + 3
  const b = s.bays.甲位
  assert.match(nearDeadline(s), /甲位缺4支吸管/)
  b.straws = 4
  assert.match(nearDeadline(s), /甲位未封袋/)
  b.sealed = true
  assert.match(nearDeadline(s), /核袋赶不上/)
  o.due += 0.01
  assert.doesNotMatch(nearDeadline(s), /赶不上/)
  act(s, '甲位', 0)
  assert.match(nearDeadline(s), /未读到 4/)
})
