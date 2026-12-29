import { sweepTicket } from '../../src/sweep-ticket.js'
import { room, command } from '../../src/coop.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { cup } from '../../src/prep.js'
import { fresh, act, tick } from '../../src/shop.js'
import { pearlPass } from '../../src/pearl-pass.js'

function sweep(online = false) {
  const s = fresh()
  s.kitchen.tray = { stage: 'ready', left: 3, end: 0 }
  act(s, '端珠盒', 0)
  for (let i = 8; i <= 10; i++) s.slots[i] = cup()
  if (online) s.revisions = { 8: 0, 9: 0, 10: 0 }
  const g = { seen: new Set([8]), pending: new Map(), wait: 0 }
  act(s, 8, 0)
  assert.equal(
    pearlPass(s, 0, g, [8, 9, 9, 10], () => true),
    undefined,
  )
  assert.deepEqual([...g.pending.keys()], [9, 10])
  tick(s, 0.6)
  assert.equal(s.kitchen.tray.left, 2)
  return { s, g }
}
test('快扫后换杯，跳过新杯，已扫杯位不重复排队', () => {
  const { s, g } = sweep()
  s.slots[9] = cup()
  assert.equal(
    pearlPass(s, 0, g, [9], () => true, true),
    undefined,
  )
  assert.equal(
    pearlPass(s, 0, g, [9], () => true),
    10,
  )
  assert.equal(s.kitchen.tray.left, 2)
})
test('联机快照按杯位版本区分换杯与同步', () => {
  for (const changed of [false, true]) {
    const { s, g } = sweep(true)
    s.slots[9] = structuredClone(s.slots[9])
    if (changed) s.revisions[9]++
    assert.equal(
      pearlPass(s, 0, g, [], () => true),
      changed ? 10 : 9,
    )
  }
})
test('排队期间复核容量、封口、污染、已有珍珠、可达性和保质期', () => {
  for (const patch of [
    { tea: 470 },
    { lid: true },
    { tainted: true },
    { pearls: 1 },
    {},
  ]) {
    const { s, g } = sweep()
    Object.assign(s.slots[9], patch)
    assert.equal(
      pearlPass(s, 0, g, [], (i) => i === 10 || Object.keys(patch).length),
      10,
    )
  }
  const { s, g } = sweep()
  s.time += 1000
  assert.equal(
    pearlPass(s, 0, g, [], () => true),
    undefined,
  )
  assert.equal(g.pending.size, 0)
})

function signedPass() {
  const s = room()
  s.kitchen.tray = { stage: 'ready', left: 3, end: 0 }
  act(s, '端珠盒', 0)
  const c = (s.slots[8] = {
    ...cup(),
    label: {
      id: 1,
      n: 1,
      qty: 1,
      drink: 'pearlSnow',
      ice: true,
      sugar: 2,
      extraPearls: true,
    },
  })
  s.book.queue.push({ ...c.label, left: 1, start: 0, due: 180 })
  const g = { byLabel: true, seen: new Set(), pending: new Map(), wait: 0 }
  const next = () => pearlPass(s, 0, g, [8], () => true)
  return { s, c, next }
}
test('按签扫杯在首勺落稳后复核分层、改签和换杯，不追着空位补第二勺', () => {
  for (const change of [
    (c) => (c.label.void = true),
    (c) => (c.label.extraPearls = false),
    (c) => (c.topTea = c.tea = 50),
    (c) => (c.pearls = 0),
    (c, s) => (s.slots[8] = structuredClone(c)),
  ]) {
    const { s, c, next } = signedPass()
    assert.equal(next(), 8)
    act(s, 8, 0)
    assert.equal(next(), undefined)
    tick(s, 0.7)
    assert.equal(c.pearls, 1)
    change(c, s)
    assert.equal(next(), undefined)
    assert.equal(next(), undefined)
    assert.equal(s.kitchen.tray.left, 2)
  }
})
test('已有一勺时只补一勺，联机迟到的重复请求不消耗盒内库存', () => {
  const { s, c, next } = signedPass()
  c.pearls = 1
  assert.equal(next(), 8)
  const req = {
    id: 8,
    h: 0,
    expectedTool: '端珠盒',
    pearlNeed: 1,
    pearlPass: sweepTicket(s, c),
  }
  assert.match(command(s, 0, { ...req, pearlNeed: 2 }), /重新扫杯/)
  assert.equal(s.kitchen.tray.left, 3)
  command(s, 0, req)
  tick(s, 0.7)
  assert.equal(c.pearls, 2)
  assert.match(command(s, 0, req), /重新扫杯/)
  assert.equal(next(), undefined)
  assert.equal(s.kitchen.tray.left, 2)
})
test('两张同款双珠单，第一勺后原地改贴另一张有效签，不替新单补第二勺', () => {
  const { s, c, next } = signedPass()
  s.book.queue.push({ ...s.book.queue[0], id: 2 })
  assert.equal(next(), 8)
  act(s, 8, 0)
  tick(s, 0.7)
  const original = sweepTicket(s, c)
  c.label.id = 2
  assert.ok(sweepTicket(s, c))
  assert.equal(next(), undefined)
  assert.match(
    command(s, 0, {
      id: 8,
      h: 0,
      expectedTool: '端珠盒',
      pearlNeed: 1,
      pearlPass: original,
    }),
    /重新扫杯/,
  )
  assert.equal(s.kitchen.tray.left, 2)
})
test('订单已取消而杯签还在手边，按签不舀，手动仍保留', () => {
  const { s, next } = signedPass()
  s.book.queue = []
  assert.equal(next(), undefined)
  act(s, 8, 0)
  tick(s, 0.7)
  assert.equal(s.slots[8].pearls, 1)
})

test('绵瓜先搅打再按签铺双珠，未打的瓜杯不占勺，延迟请求同样拦住', () => {
  const { s, c, next } = signedPass()
  for (const l of [s.book.queue[0], c.label])
    Object.assign(l, { drink: 'pearlVelvet', sugar: 1 })
  Object.assign(c, { fruit: true, tea: 85, ice: true, milk: 130, sugar: 1 })
  const packet = {
    id: 8,
    h: 0,
    expectedTool: '端珠盒',
    pearlNeed: 2,
    pearlPass: sweepTicket(s, c),
  }
  assert.ok(packet.pearlPass)
  assert.equal(next(), undefined)
  assert.match(command(s, 0, packet), /重新扫杯/)
  assert.equal(s.kitchen.tray.left, 3)
  c.blended = true
  assert.equal(next(), 8)
  command(s, 0, packet)
  tick(s, 0.7)
  assert.equal(c.pearls, 1)
  assert.equal(next(), 8)
  command(s, 0, { ...packet, pearlNeed: 1 })
  tick(s, 0.7)
  assert.equal(c.pearls, 2)
  assert.equal(s.kitchen.tray.left, 1)
})
