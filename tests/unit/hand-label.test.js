import { room, command } from '../../src/coop.js'
import { prepareShoot, shoot } from '../../tools/sim/simulate-photo.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { expire, peelId } from '../../src/labels.js'

function setup(h, many = true) {
  const s = fresh()
  if (many) s.book.visits = 3
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 17)
  act(s, '标签机', h)
  act(s, '取杯', 1 - h)
  return s
}
test('双手贴签只移第一张，按到一半保存不重印，余签能扫台面和退回', () => {
  for (const h of [0, 1]) {
    let s = setup(h)
    const original = s.hands[h].strip[0]
    act(s, '手中贴签', h)
    assert.equal(s.hands[1 - h].label, original)
    tick(s, 0.11)
    s = restore(JSON.parse(JSON.stringify(s)))
    act(s, '手中贴签', h)
    assert.equal(s.hands[h].count, 4)
    act(s, 4, 1 - h)
    assert.equal(s.slots[4].paste, undefined)
    act(s, '取杯', 1 - h)
    act(s, 5, 1 - h)
    act(s, 5, h)
    act(s, '标签机', h)
    assert.equal(s.slots[4].label.n, 1)
    assert.equal(s.slots[5].label.n, 2)
    assert.deepEqual(
      s.printer.roll.map((l) => l.n),
      [3, 4, 5],
    )
  }
})
test('最后一张贴好腾手，订单取消后手持散签和已贴杯均不可复用', () => {
  for (const applied of [true, false]) {
    const s = setup(0, false)
    if (applied) act(s, '手中贴签', 0)
    expire(s, s.book.queue[0].id)
    act(s, '手中贴签', 0)
    if (applied) {
      assert.equal(s.hands[0], null)
      assert.equal(s.hands[1].label.void, true)
    } else {
      assert.equal(s.hands[0].strip[0].void, true)
      assert.ok(!s.hands[1].label)
    }
  }
})
test('拒绝污染、过期、正在出料的杯及非杯工具，原签留手', () => {
  for (const props of [
    { tainted: true },
    { stale: true },
    { until: 1 },
    { atBlender: true },
    { dose: { field: 'milk', start: 17 } },
    { tool: '瓜盆' },
  ]) {
    const s = setup(1)
    Object.assign(s.hands[0], props)
    act(s, '手中贴签', 1)
    assert.equal(s.hands[1].count, 5)
    assert.ok(!s.hands[0].label)
  }
})

test('海报两杯贴反，原签过手、读档、换签再交四杯，不重印不重做', () => {
  for (const h of [0, 1]) {
    let s = prepareShoot(shoot(true))
    const [a, b] = s.slots.slice(8, 10)
    const expected = JSON.stringify([a, b])
    ;[a.label, b.label] = [b.label, a.label]
    const cup = 1 - h
    act(s, 8, cup)
    const id = peelId(a.label)
    assert.match(act(s, id, h), /揭下/)
    assert.equal(a.label, undefined)
    act(s, id, h)
    s = restore(JSON.parse(JSON.stringify(s)))
    assert.equal(s.hands[h].strip.length, 1)
    act(s, 8, cup)
    act(s, 9, cup)
    assert.match(act(s, '标签机', cup), /改贴/)
    act(s, 9, cup)
    act(s, 8, cup)
    act(s, '手中贴签', h)
    act(s, 8, cup)
    assert.deepEqual(
      JSON.parse(JSON.stringify(s.slots.slice(8, 10))),
      JSON.parse(expected),
    )
    assert.equal(s.printer.roll.length, 0)
    for (const k of ['打包袋', 9, 11, 10, 8, '甲位']) act(s, k, 0)
    tick(s, s.book.queue[0].pickupAt - s.time + 3.02)
    assert.equal(s.served, 4)
    assert.equal(s.ledger.flows.售茶, 4400)
  }
})
test('揭签拒绝错号、脏手、交接中、过期与取消单', () => {
  const s = setup(0, false)
  act(s, '手中贴签', 0)
  const c = s.hands[1],
    l = c.label,
    id = peelId(l)
  for (const [o, k, v] of [
    [s.clean.hands, 0, true],
    [s, 'offer', {}],
    [c, 'stale', true],
    [c, 'tainted', '退杯'],
    [c, 'dose', {}],
  ]) {
    const before = o[k]
    o[k] = v
    act(s, id, 0)
    assert.equal(c.label, l)
    o[k] = before
  }
  act(s, id + '改', 0)
  assert.equal(c.label, l)
  expire(s, l.id)
  act(s, id, 0)
  assert.equal(c.label, l)
  assert.equal(s.hands[0], null)
})
test('搭档验杯揭签只动自己双手，迟到的旧指令不能揭掉新签', () => {
  const s = room(prepareShoot(shoot(true)))
  const run = (id, h) => command(s, 1, { id, h })
  run(8, 1)
  const id = peelId(s.partner.hands[1].label)
  run(id, 0)
  assert.equal(s.partner.hands[0].strip[0].n, 1)
  run('手中贴签', 0)
  run(8, 1)
  run(9, 1)
  run(id, 0)
  assert.equal(s.partner.hands[1].label.n, 2)
  assert.equal(s.partner.hands[0], null)
  assert.deepEqual(s.hands, [null, null])
})
