import test from 'node:test'
import assert from 'node:assert/strict'
import { redTeam } from '../../tools/red-handoff.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { trackPlaces } from '../../src/occupancy.js'
import { staffAlert } from '../../src/staff.js'

function until(s, when) {
  for (let i = 0; i < 500; i++) {
    tick(s, 0.1)
    if (when(s.staff)) return
  }
  assert.fail(s.staff.task)
}
function ready(ml = 1000) {
  const s = redTeam()
  s.blackPot = { ml, until: 180 }
  act(s, '店员接红茶', 0)
  return s
}
test('两人同壶，阿满双手只跑一趟。首杯出茶中读档，撤派仍做完手上的杯', () => {
  const times = []
  for (const double of [false, true]) {
    let s = redTeam(double)
    act(s, '店员红壶', 0)
    act(s, '店员接红茶', 0)
    until(s, (w) => w.hands.some((c) => c?.dose?.field === 'tea' && c.tea > 0))
    assert.equal(s.blackPot.ml, 750)
    assert.equal(s.staff.hands.filter(Boolean).length, double ? 2 : 1)
    s = restore(JSON.parse(JSON.stringify(s)))
    if (double) act(s, '店员接红茶', 1)
    until(s, () => s.bays.甲位.cups.length === 2)
    assert.equal(s.blackPot.ml, 500)
    assert.equal(s.ledger.staffRedMl, 500)
    assert.equal(s.redStock.count, redTeam().redStock.count - 1)
    assert.deepEqual(
      s.bays.甲位.cups.map((c) => [c.tea, c.milk, c.sugar, c.black, c.lid]),
      [
        [250, 130, 1, true, true],
        [250, 130, 2, true, true],
      ],
    )
    times.push([s.time, s.staff.walked])
  }
  assert.ok(times[1][0] < times[0][0] && times[1][1] < times[0][1])
})
test('尾茶只够一杯，只带一杯，不倒掉余茶。奶糖先留在架上', () => {
  const s = ready(450)
  until(s, (w) => w.task === '接红茶')
  assert.equal(s.staff.hands.filter(Boolean).length, 1)
  until(s, () => s.bays.甲位.cups.length === 1)
  tick(s, 4)
  assert.equal(s.blackPot.ml, 200)
  assert.equal(s.ledger.staffRedMl, 250)
  assert.match(staffAlert(s), /200.*250/)
  assert.equal(s.slots[9].milk || 0, 0)
})
test('未派、已撤、已有茶底、余期短、混茶、错糖均留杯', () => {
  for (const change of [
    (s) => delete s.staff.redTap,
    (s) => act(s, '店员接红茶', 1),
    (s) => (s.slots[8].tea = 30),
    (s) => (s.blackPot.until = 90),
    (s) => (s.slots[8].mixedTea = true),
    (s) => (s.slots[8].sugar = 4),
  ]) {
    const s = ready()
    act(s, 9, 0)
    change(s)
    tick(s, 14)
    assert.equal(s.blackPot.ml, 1000, String(change))
    assert.ok(s.slots[8], String(change))
  }
})
test('同伴先取尾茶，员工带着空杯也不会凭空出料', () => {
  const s = ready(250)
  until(s, (w) => w.task === '接红茶')
  act(s, 9, 0)
  assert.match(act(s, '接红茶', 0), /250/)
  tick(s, 8)
  assert.equal(s.blackPot.ml, 0)
  assert.equal(s.ledger.staffRedMl, undefined)
  assert.equal(s.bays.甲位.cups.length, 0)
  assert.equal(s.hands[0].tea, 250)
  const waiting = [...s.slots, ...s.staff.hands].find((c) => c?.label?.n === 3)
  assert.ok(waiting && !waiting.tea && !waiting.milk)
})
test('壶嘴派工受距离、旧消息保护。撤派不干扰壶盖', () => {
  const s = room(redTeam())
  const use = (h) => command(s, 1, { id: '店员接红茶', h })
  assert.match(use(0), /离工位太远/)
  Object.assign(s.positions[1], { x: -2, z: 2 })
  const t = trackPlaces(),
    snap = t.snapshot(s)
  act(s, '店员红壶', 0)
  assert.match(use(0), /阿满/)
  assert.ok(s.staff.redTap)
  assert.match(
    t.changed(s, { id: '店员接红茶', revision: snap.店员接红茶 }),
    /状态已变/,
  )
  use(1)
  assert.ok(!s.staff.redTap && s.prepper.redOrder)
})
