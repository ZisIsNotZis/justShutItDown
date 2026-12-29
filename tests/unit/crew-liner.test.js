import { linerTicket, nextBagBay } from '../../src/cold-liner.js'
import { bagStatus } from '../../src/packing.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { doubleMorning, runDouble } from '../../tools/sim/simulate-pearl-batch.mjs'
import { until } from '../../tools/sim/simulate-trips.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { shiftRoster } from '../../src/roster.js'

function ready() {
  const s = doubleMorning()
  for (const id of ['请店员', '店员冰袋', '接单开关', '接单开关']) act(s, id, 1)
  return s
}
test('阿满自己提袋去后场，装冰后改派仍送完，读档后不重复花钱', () => {
  let s = ready()
  assert.ok(shiftRoster(s).staff.coldDuty)
  until(s, () => s.staff.hands[0]?.coldUntil)
  assert.ok(s.staff.x < -2)
  assert.equal(s.ice.reserve, 22)
  act(s, '店员冰袋', 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  until(s, () => s.bays.甲位)
  assert.ok(s.bays.甲位.coldUntil > s.time)
  act(s, '甲位', 0)
  act(s, '打包袋', 0)
  act(s, '店员冰袋', 1)
  tick(s, 14)
  assert.equal(s.ledger.flows.隔层冰袋, -50)
  assert.equal(s.ledger.flows.打包袋, -25)
  assert.equal(s.staff.hands[0], null)
})
test('搭档先放、原料不足、撤派和预留款变化都在装冰之前退袋', () => {
  for (const mode of ['搭档', '缺冰', '撤派', '留款']) {
    const s = room(ready())
    until(s, () => s.staff.task === '装隔层冰袋')
    if (mode === '搭档')
      for (const id of ['打包袋', '乙位']) command(s, 1, { id, h: 0 })
    if (mode === '缺冰') s.ice.reserve = 0
    if (mode === '撤派') act(s, '店员冰袋', 1)
    if (mode === '留款') {
      s.money = 1
      act(s, '代订留款', 0)
    }
    until(s, () => !s.staff.hands[0])
    assert.equal(s.ledger.flows.打包袋 ?? 0, mode === '搭档' ? -25 : 0, mode)
    assert.ok(!s.ledger.flows.隔层冰袋)
  }
})
test('慢速备茶，阿满同时往返后场，四杯双珠只花一套冰袋钱', () => {
  for (const first of [true, false])
    for (const stand of [true, false]) {
      const { s, margin } = runDouble({ crew: true, dt: 1, first, stand })
      assert.ok(margin > 0)
      assert.deepEqual(
        [s.served, s.ledger.flows.打包袋, s.ledger.flows.隔层冰袋],
        [4, -25, -50],
      )
    }
})
test('第二单还未开做先不装冰，预留单号跟着袋子换位并在到期后失效', () => {
  let s = doubleMorning()
  s.book.people.一中小周 = { ...s.book.people.小区保安, reservedFrom: 8 }
  for (const id of ['请店员', '店员冰袋', '接单开关', '接单开关']) act(s, id, 1)
  tick(s, 25)
  assert.equal(s.bays.乙位, null)
  assert.equal(s.ledger.flows.隔层冰袋, -50)
  for (let i = 2; i <= 6; i++)
    for (const id of ['取杯', '标签机', i]) act(s, id, 0)
  until(s, () => s.bays.乙位)
  act(s, '甲位', 0)
  act(s, '乙位', 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '甲位', 1)
  act(s, '乙位', 0)
  const [a, b] = s.book.queue
  assert.equal(nextBagBay(s, a), '乙位')
  assert.equal(nextBagBay(s, b), '甲位')
  assert.match(bagStatus(s, s.bays.甲位), /预留 #2/)
  assert.equal(linerTicket(s, s.bays.甲位), b)
  assert.equal(s.ledger.flows.隔层冰袋, -100)
  s.bays.甲位.coldUntil = s.time
  assert.equal(linerTicket(s, s.bays.甲位), undefined)
  assert.doesNotMatch(bagStatus(s, s.bays.甲位), /预留/)
})
test('两单八杯双珠分批保冷，慢速跟单用两袋交齐', () => {
  for (const first of [true, false])
    for (const stand of [true, false])
      for (const spray of [true, false]) {
        const { s } = runDouble({
          pair: true,
          crew: true,
          dt: 0.8,
          first,
          stand,
          spray,
        })
        assert.deepEqual(
          [
            s.served,
            s.ledger.errors,
            s.ledger.flows.售茶,
            s.ledger.flows.打包袋,
            s.ledger.flows.隔层冰袋,
          ],
          [8, 0, 11200, -50, -100],
        )
      }
})
test('八杯每步一秒，阿满补冰洗切，自动搅拌提篮，接杯架上等到绿灯再取', () => {
  for (const first of [false, true])
    for (const stand of [false, true])
      for (const spray of [false, true]) {
        const { s, events } = runDouble({
          crew: true,
          pair: true,
          dt: 1,
          kettle: true,
          fruit: true,
          refill: true,
          first,
          stand,
          spray,
        })
        assert.deepEqual(
          [s.served, s.ledger.errors, s.ledger.flows.售茶],
          [8, 0, 11200],
        )
        if (stand && !spray) {
          assert.ok(events.some((e) => e.includes('趁洗缸给下一杯加冰')))
          assert.ok(!events.some((e) => e.includes('点空圆垫寄放杯子')))
        }
      }
})
