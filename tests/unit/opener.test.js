import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { closingGuide } from '../../src/closing-guide.js'
import { earned, open } from '../../tools/sim/simulate-office.mjs'
import { trace } from '../../tools/trace-line.mjs'
function install(s = fresh()) {
  for (const id of ['撑袋架', '整摞袋', '撑袋架']) act(s, id, 0)
  return s
}
function cup(s, h) {
  act(s, '取杯', h)
  act(s, '标签机', h)
  Object.assign(s.hands[h], {
    tea: 300,
    ice: true,
    hits: 4,
    fruit: true,
    lid: true,
    until: s.time + 120,
  })
}
test('换班保留已装耗材，补架只拿走缺额，手中余袋必须退', () => {
  const s = install()
  assert.equal(s.ledger.flows.设备, -1800)
  assert.equal(s.ledger.flows.打包袋, undefined)
  s.opener.left = 3
  act(s, '整摞袋', 0)
  act(s, '撑袋架', 0)
  assert.equal(s.hands[0].count, 3)
  assert.equal(closingGuide(s)[0], '整摞袋')
  assert.match(act(s, '打烊', 1), /退回整摞袋/)
  act(s, '整摞袋', 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.equal(s.opener.left, 10)
})
test('无签、未封、过期和污手均不出袋，两席共用最后一袋不重扣', () => {
  const s = room(install(earned()))
  open(s)
  s.opener.left = 1
  act(s, '取杯', 0)
  act(s, '甲位', 0)
  assert.equal(s.bays.甲位, null)
  act(s, '标签机', 0)
  act(s, '甲位', 0)
  assert.equal(s.bays.甲位, null)
  const c = s.hands[0]
  c.lid = true
  c.until = s.time
  act(s, '甲位', 0)
  c.until = s.time + 12
  s.clean.hands[0] = true
  act(s, '甲位', 0)
  assert.equal(s.opener.left, 1)
  s.clean.hands[0] = false
  cup(s, 1)
  s.partner.hands[1] = s.hands[1]
  s.hands[1] = null
  command(s, 0, { id: '甲位', h: 0 })
  command(s, 1, { id: '乙位', h: 1 })
  assert.ok(s.partner.hands[1])
  assert.equal(s.bays.乙位, null)
  command(s, 1, { id: '甲位', h: 1 })
  assert.equal(s.bays.甲位.cups.length, 2)
  assert.equal(s.opener.left, 0)
  assert.equal(s.ledger.flows.打包袋, -25)
})
test('阿满双手接杯后末袋被用，先腾手再拿普通袋，读档续装', () => {
  let s = install(earned())
  open(s)
  s.opener.left = 1
  for (const id of ['请店员', '店员装袋', '接杯区域', '接杯区域']) act(s, id, 0)
  for (const i of [3, 4]) {
    cup(s, 0)
    s.hands[0].lid = false
    act(s, i, 0)
  }
  for (let i = 0; i < 100 && !s.staff.hands[0]; i++) tick(s, 0.1)
  assert.ok(s.staff.hands.every((c) => c?.fruit))
  cup(s, 0)
  act(s, '乙位', 0)
  act(s, '乙位', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 35)
  assert.equal(s.staff.packed, 2)
  assert.equal(s.bays.甲位.cups.length, 2)
  assert.equal(s.ledger.flows.打包袋, -50)
  assert.equal(s.opener.used, 1)
})
test('百杯对照，逐格与整排两条动线均少往返，袋费不变', () => {
  for (const rolling of [true, false]) {
    const options = { rolling, cutter: true }
    const a = trace(options),
      b = trace({ ...options, opener: true })
    assert.equal(b.cost, -625)
    assert.equal(b.cost, a.cost)
    assert.ok(b.staffMetres < a.staffMetres)
    assert.ok(b.trips < a.trips)
    assert.ok(b.seconds < a.seconds)
    assert.ok(b.waited < a.waited)
  }
})
