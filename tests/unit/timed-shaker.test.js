import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { shakerLight, shakerHint } from '../../src/shaker.js'

function shop() {
  const s = fresh()
  s.money = 220
  act(s, '摇茶机', 0)
  act(s, '摇茶机', 1)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  Object.assign(o, {
    drink: 'cloud',
    qty: 2,
    left: 2,
    sugar: 1,
    ice: true,
    pickupAt: 48,
    deadline: 120,
  })
  return s
}
function serve(s, i = 11, h = 0, o = s.book.queue[0], lid = true) {
  const label = { id: o.id, n: i - 10, drink: o.drink, ice: true, sugar: 1 }
  const c = {
    ...cup(),
    tea: label.drink === 'cloud' ? 220 : 330,
    milk: label.drink === 'cloud' ? 130 : 0,
    sugar: 1,
    lid,
    ice: true,
    iceAt: [0],
    until: 110,
    label,
  }
  s.hands[h] = c
  act(s, i, h)
  return c
}
test('两头跟不同取餐钟，压盖、混匀、待机、打泡跨存档与长帧', () => {
  const s = shop()
  for (const id of ['装压盖', '封杯', '左盖仓', '封杯', '右盖仓']) act(s, id, 0)
  const a = s.book.queue[0],
    b = { ...a, id: 77, drink: 'foam', pickupAt: 36 }
  s.book.queue.push(b)
  serve(s, 11, 0, a, false)
  serve(s, 12, 1, b, false)
  const coarse = restore(JSON.parse(JSON.stringify(s)))
  tick(coarse, 34)
  tick(s, 2)
  assert.deepEqual([s.slots[11].shakes, s.slots[12].shakes || 0], [4, 0])
  assert.equal(s.shaker.feed.finished, 2)
  assert.equal(s.shaker.finished, 0)
  assert.match(shakerHint(s, 11), /奶已匀.*30 秒/)
  assert.match(act(s, '摇茶机', 1), /蓝灯/)
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(t, 18.5)
  assert.equal(shakerLight(t, 11), 'waiting')
  assert.equal(shakerLight(t, 12), 'busy')
  tick(t, 13.5)
  assert.equal(t.shaker.finished, 2)
  for (const i of [11, 12]) {
    assert.equal(shakerLight(t, i), 'ready')
    assert.equal(t.slots[i].foamUntil, coarse.slots[i].foamUntil)
    assert.ok(Math.abs(t.slots[i].foamUntil - [63.04, 51.04][i - 11]) < 1e-6)
    assert.equal(t.slots[i].until, 110)
  }
  tick(t, 31)
  assert.equal(t.shaker.finished, 2)
  assert.equal(shakerLight(t, 11), 'flat')
})
test('蓝灯允许联机搭档取杯，换杯后旧定时不打新杯', () => {
  const s = room(shop())
  s.positions.forEach((p) => (p.x = 1.72))
  const c = serve(s)
  tick(s, 2)
  command(s, 1, { id: 11, h: 1 })
  assert.equal(s.partner.hands[1], c)
  assert.equal(c.shakes, 4)
  s.hands[0] = { ...cup(), lid: true }
  act(s, 11, 0)
  tick(s, 35)
  assert.equal(s.shaker.finished, 0)
  assert.ok(!c.foamUntil)
  assert.ok(!s.slots[11].shakes)
  assert.match(act(s, '摇茶机', 1), /即摇档/)
})
test('等候中签废、变质、取餐取消或已交不再自动启动', () => {
  for (const cancel of [
    (s, c) => (c.label.void = true),
    (s, c) => (c.until = 4),
    (s, c) => (c.tainted = true),
    (s) => (s.book.queue = []),
    (s) => (s.book.queue[0].handoffs = [{ numbers: [1] }]),
  ]) {
    const s = shop()
    const c = serve(s)
    tick(s, 2)
    cancel(s, c)
    tick(s, 34)
    assert.ok(!c.foamUntil)
    assert.equal(s.shaker.finished, 0)
    assert.deepEqual(s.shaker.waiting, {})
  }
})
test('临近取餐才放杯，四下混匀还没结束就到启动时刻，连续摇完只记一杯', () => {
  const s = shop()
  s.book.queue[0].pickupAt = 16.5
  const c = serve(s)
  tick(s, 2.1)
  assert.equal(c.shakes, 8)
  assert.equal(s.shaker.finished, 1)
  assert.ok(Math.abs(c.foamUntil - 32.08) < 1e-6)
})
test('蓝灯等候时阿满不拔杯，预订客到店前接走两杯成品', () => {
  const s = shop()
  act(s, '请店员', 0)
  act(s, '店员装袋', 0)
  serve(s, 11)
  serve(s, 12)
  tick(s, 30)
  assert.equal(shakerLight(s, 11), 'waiting')
  assert.equal(shakerLight(s, 12), 'waiting')
  tick(s, 30)
  assert.equal(s.shaker.finished, 2)
  assert.equal(s.staff.packed, 2)
  assert.equal(s.served, 2)
})
test('同杯同刻放上夹具，即摇档起泡太早，预订档能撑到取餐核单', () => {
  const a = shop(),
    b = shop()
  act(a, '摇茶机', 1)
  for (const s of [a, b]) {
    serve(s)
    tick(s, 51)
    assert.equal(s.shaker.finished, 1)
    assert.equal(s.slots[11].shakes, 8)
  }
  assert.equal(shakerLight(a, 11), 'flat')
  assert.equal(shakerLight(b, 11), 'ready')
})
