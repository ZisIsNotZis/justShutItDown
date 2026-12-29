import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { pressIntent, pumpHint } from '../../src/press.js'
import { stagedRow, inletRow } from '../../tools/row-fixture.mjs'

test('五杯自启只认完整可做的一排，补好最后一项才开机', () => {
  for (const spoil of [
    (s) => (s.slots[7].label.void = true),
    (s) => (s.slots[7].label.n = 1),
    (s) => (s.slots[7].ice = true),
    (s) => (s.slots[7].fruit = false),
    (s) => (s.slots[7].until = s.time + 10),
    (s) => (s.slots[7].tainted = true),
    (s) => (s.press.dirtyUntil = s.time + 10),
    (s) => (s.jug.dock.tea = 1499),
    (s) => (s.jug.dock.until = s.time + 10),
  ]) {
    const s = stagedRow()
    act(s, '整排自启', 0)
    const before = structuredClone(s)
    spoil(s)
    tick(s, 1)
    assert.equal(s.press.stage, 'idle', pumpHint(s))
    assert.equal(s.press.count, 0)
    s.slots[7] = before.slots[7]
    s.jug.dock = before.jug.dock
    s.press.dirtyUntil = null
    tick(s, 1)
    assert.ok(s.press.linked)
  }
})

test('首杯出茶中途读档，先拿首杯不打断后四杯，交齐不重启', () => {
  const s = stagedRow()
  act(s, '整排自启', 0)
  tick(s, 2)
  assert.equal(s.press.stage, 'dose')
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(t, 1.2)
  act(t, 3, 0)
  assert.equal(t.hands[0].tea, 300)
  tick(t, 25)
  assert.equal(t.press.count, 20)
  assert.equal(t.ledger.autoRows, 1)
  assert.equal(t.jug.dock.tea, 0)
  assert.equal(t.press.filled, 5)
})
test('撤走下一杯会停机，原杯放回也要重新授权', () => {
  const s = stagedRow()
  act(s, '整排自启', 0)
  tick(s, 1)
  act(s, 4, 0)
  tick(s, 5)
  assert.equal(s.press.stage, 'idle')
  assert.ok(!s.press.rowAuto)
  act(s, 4, 0)
  tick(s, 10)
  assert.match(pumpHint(s), /左2.*停机/)
  assert.equal(s.press.filled, 1)
  assert.equal(s.jug.dock.tea, 1200)
})
test('两席同时开自启只受理一次，急停后读档不自启，关秤也撤销自启', () => {
  const s = room(stagedRow())
  for (const p of s.positions) Object.assign(p, { x: -1.4, z: 1.54 })
  const id = '整排自启'
  const cmd = { id, h: 0, pressStamp: pressIntent(s, id) }
  assert.match(command(s, 0, cmd), /自启/)
  assert.match(command(s, 1, cmd), /状态已变/)
  tick(s, 0.2)
  act(s, '联动泵', 0)
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(t, 12)
  assert.equal(t.press.count, 0)
  assert.ok(!t.press.rowAuto)
  act(t, id, 0)
  assert.ok(t.press.rowAuto)
  act(t, '读签秤', 0)
  assert.ok(!t.press.rowAuto)
})

test('五张签先到就接茶，壶满仍等分瓜，读档不多扣主桶', () => {
  const s = inletRow()
  const c = s.slots[7]
  c.fruit = false
  act(s, '店员分瓜', 0)
  act(s, '整排自启', 1)
  tick(s, 2)
  assert.ok(s.jug.running && s.jug.rowTickets)
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(t, 8)
  assert.equal(t.press.count, 0)
  assert.equal(t.jug.dock.tea, 1500)
  assert.equal(t.tea, 0)
  t.slots[7].fruit = true
  tick(t, 20)
  assert.equal(t.press.filled, 5)
  assert.equal(t.ledger.rowDraws, 1)
  assert.equal(t.jug.dock.tea, 0)
})
test('自动接茶途中手动关阀、撤签、关整排时保留余茶且不重开', () => {
  for (const stop of [
    (s) => act(s, '大口阀', 0),
    (s) => (s.slots[5].label.void = true),
    (s) => act(s, '整排自启', 0),
  ]) {
    const s = inletRow()
    act(s, '整排自启', 1)
    tick(s, 2)
    const ml = s.jug.dock.tea
    assert.ok(ml > 0 && ml < 1500)
    stop(s)
    tick(s, 1)
    s.slots[5].label.void = false
    tick(s, 20)
    assert.ok(!s.jug.running && !s.press.rowFill)
    assert.equal(s.jug.dock.tea, ml)
    assert.ok(Math.abs(s.tea + ml - 1500) < 1e-8)
  }
})
test('主桶缺量、过期或小阀占用，不得抢开大口阀', () => {
  for (const change of [
    (s) => (s.tea = 1499),
    (s) => (s.teaDate = s.time + 12),
    (s) => (s.open = true),
  ]) {
    const s = inletRow()
    change(s)
    act(s, '整排自启', 1)
    tick(s, 1)
    assert.ok(!s.jug.running)
    assert.equal(s.jug.dock.tea, 0)
  }
})
