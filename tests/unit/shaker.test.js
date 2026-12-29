import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore, act, tick } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { shakerHeight, shakerPrice } from '../../src/shaker.js'
import { tasks } from '../../src/hygiene.js'
function milk(shakes = 0) {
  return {
    ...cup(),
    tea: 220,
    milk: 130,
    sugar: 1,
    lid: true,
    shakes,
    until: 80,
  }
}
function installed() {
  const s = fresh()
  s.money = 100
  act(s, '摇茶机', 0)
  return s
}
test('摇茶机安装须腾位且现金足够，机身跨日，旧档不强装', () => {
  const s = fresh()
  act(s, '摇茶机', 0)
  assert.ok(!s.shaker)
  s.money = 100
  s.slots[12] = cup()
  act(s, '摇茶机', 0)
  assert.equal(s.money, 100)
  s.slots[12] = null
  act(s, '摇茶机', 0)
  act(s, '摇茶机', 0)
  assert.equal(s.money, 100 - shakerPrice)
  assert.equal(s.ledger.flows.设备, -100 * shakerPrice)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.ok(s.shaker)
  assert.equal(s.ledger.flows.设备, undefined)
})
test('双头错峰接手剩余摇次，半程读档与长步结果相同；不能带夹打烊', () => {
  const s = installed()
  s.hands = [milk(), milk(2)]
  act(s, 11, 0)
  tick(s, 0.13)
  assert.ok(shakerHeight(s, 11) > 0.08)
  act(s, 12, 1)
  tick(s, 0.26)
  assert.deepEqual(
    s.slots.slice(11, 13).map((c) => c.shakes),
    [1, 3],
  )
  assert.match(act(s, '打烊', 0), /松夹/)
  assert.deepEqual(s.hands, [null, null])
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 0.27)
  assert.ok(s.shaker.jobs[11])
  assert.ok(!s.shaker.jobs[12])
  tick(s, 1)
  tick(t, 1.27)
  assert.deepEqual(s.shaker, t.shaker)
  assert.deepEqual(s.slots, t.slots)
  assert.equal(t.shaker.finished, 2)
  assert.equal(t.slots[12].until, 80)
  assert.equal(shakerHeight(s, 11), 0)
  assert.deepEqual(tasks(s), [])
  act(s, 11, 0)
  act(s, 11, 0)
  assert.deepEqual(s.shaker.jobs, {})
})
test('联机共用夹具，搭档不能抢杯或套袋，完成后能接走原杯', () => {
  const s = room(installed())
  s.positions.forEach((p) => (p.x = 1.72))
  const c = milk()
  c.label = { id: 2, n: 1, qty: 1 }
  s.partner.hands[1] = c
  command(s, 1, { id: 11, h: 1 })
  act(s, '打包袋', 0)
  for (const h of [0, 1]) assert.match(command(s, 0, { id: 11, h }), /夹具/)
  assert.equal(s.hands[0].cups.length, 0)
  tick(s, 1.1)
  command(s, 0, { id: 11, h: 1 })
  assert.equal(s.hands[1], c)
  assert.equal(c.shakes, 4)
  assert.equal(s.slots[11], null)
})
test('无奶、未封、已摇匀或报废杯照常暂放，摇到一半到期也不会续期', () => {
  const s = installed()
  for (const props of [
    { milk: 0 },
    { lid: false },
    { tea: 0 },
    { stale: true },
    { until: 0 },
    { tainted: true },
    { shakes: 4 },
  ]) {
    s.hands[0] = { ...milk(), ...props }
    act(s, 11, 0)
    assert.ok(s.slots[11])
    assert.deepEqual(s.shaker.jobs, {})
    act(s, 11, 0)
  }
  s.hands[0] = { ...milk(), until: 0.4 }
  act(s, 11, 0)
  tick(s, 2)
  act(s, 11, 1)
  assert.equal(s.hands[1].until, 0.4)
  assert.match(act(s, '出餐', 1), /到期/)
})
function staffRun(machine) {
  const s = installed()
  if (!machine) delete s.shaker
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  Object.assign(o, { drink: 'latte', sugar: 1, ice: false, qty: 3, left: 3 })
  s.printer.roll = []
  for (let i = 0; i < 3; i++)
    s.slots[8 + i] = {
      ...milk(),
      lid: false,
      label: {
        id: o.id,
        n: i + 1,
        qty: 3,
        drink: 'latte',
        ice: false,
        sugar: 1,
      },
    }
  act(s, '请店员', 0)
  for (let i = 0; i < 400 && s.served < 3; i++) tick(s, 0.1)
  assert.equal(s.staff.served, 3)
  assert.equal(s.ledger.flows.售茶, 2700)
  assert.equal(s.ledger.errors, 0)
  return s
}
test('阿满在封杯台旁腾手上机，另一杯照常接取，三杯实收相同', () => {
  const manual = staffRun(false),
    auto = staffRun(true)
  assert.equal(auto.shaker.finished, 2)
  assert.ok(auto.time < manual.time)
})
test('联机手摇不能同帧重复计数，手摇一次再放下只补三下', () => {
  const s = room(installed())
  s.positions[1].x = 2
  s.partner.hands[0] = milk()
  for (let i = 0; i < 5; i++) command(s, 1, { h: 0, id: '摇匀' })
  assert.equal(s.partner.hands[0].shakes, 1)
  command(s, 1, { h: 0, id: 12 })
  tick(s, 0.77)
  assert.equal(s.slots[12].shakes, 3)
  tick(s, 0.02)
  assert.equal(s.slots[12].shakes, 4)
  assert.equal(s.shaker.finished, 1)
})
