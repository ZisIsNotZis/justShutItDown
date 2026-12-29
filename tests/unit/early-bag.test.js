import assert from 'node:assert/strict'
import test from 'node:test'
import { station, supply, until } from '../../tools/sim/simulate-trips.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'

function ready() {
  const s = station()
  supply(s)
  act(s, '店员装袋', 1)
  assert.ok(s.staff.earlyBag)
  return s
}
test('左排双手先撑真袋再接两杯，跨存档不多扣袋费', () => {
  const s = ready()
  until(s, () => s.staff.hands[0]?.tool === '打包袋')
  assert.equal(s.staff.hands[1], null)
  assert.equal(s.ledger.flows.打包袋, -25)
  const u = restore(JSON.parse(JSON.stringify(s)))
  until(u, () => u.bays.甲位)
  assert.equal(u.bays.甲位.cups.length, 0)
  assert.equal(u.monitor.current.trips.starts, 0)
  until(u, () => u.served === 4)
  assert.equal(u.monitor.current.trips.pairs, 2)
  assert.equal(u.ledger.flows.打包袋, -25)
  assert.equal(u.staff.packed, 4)
})
test('搭档抢先放袋、切回普通分工、暂停、撤走待接杯都能退掉多取的空袋', () => {
  for (const op of ['搭档', '店员装袋', '请店员', '撤杯']) {
    const s = room(ready())
    until(s, () => s.staff.hands[0]?.tool === '打包袋')
    if (op === '搭档')
      for (const id of ['打包袋', '乙位']) command(s, 1, { id, h: 0 })
    else if (op === '撤杯') {
      s.positions[1].x = -1
      for (let i = 3; i < 7; i++) command(s, i < 5 ? 0 : 1, { id: i, h: i % 2 })
    } else act(s, op, 0)
    until(s, () => !s.staff.hands[0])
    assert.equal(s.ledger.flows.打包袋 ?? 0, op === '搭档' ? -25 : 0, op)
    assert.equal(s.bays.甲位, null)
  }
})
test('现成撑袋架优先，开机未接杯不另取袋', () => {
  const s = ready()
  for (const id of ['撑袋架', '整摞袋', '撑袋架']) act(s, id, 0)
  tick(s, 1)
  assert.equal(s.staff.task, '接杯')
  until(s, () => s.served === 4)
  assert.equal(s.opener.used, 1)
  assert.equal(s.monitor.current.trips.manual, 0)
})
