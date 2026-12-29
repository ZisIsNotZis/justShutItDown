import { prepared } from '../../tools/velvet-fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { ready } from '../../tools/pearl-velvet.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { guide, focusTicket } from '../../src/guide.js'
import { tasks } from '../../src/hygiene.js'
import { quickReference } from '../../src/handbook.js'
import { install, expire } from '../../src/labels.js'
import { standHint, blenderFlow } from '../../src/blender.js'
import { volume } from '../../src/drinks.js'
function dock(wash = false) {
  const s = ready()
  if (wash) {
    s.money += 32
    act(s, '加装洗缸', 1)
  }
  const before = s.money
  act(s, '接杯架', 1)
  assert.equal(Math.round(s.money * 100), Math.round(before * 100) - 2400)
  act(s, '搅拌机', 0)
  tick(s, 1.1)
  act(s, '珍珠锅', 0)
  assert.equal(guide(s)[0], '接杯架')
  act(s, '接杯架', 0)
  assert.deepEqual(s.hands, [null, null])
  return s
}
test('自动接杯途中读档，取杯锁、杯签和整缸守恒，洗缸按实际结束时间计一次', () => {
  const s = dock(true)
  assert.equal(focusTicket(s), s.blender.cup.label)
  assert.equal(quickReference(s, '接杯架')[0].key, 'pearlVelvet')
  install(s)
  assert.deepEqual(s.printer.roll, [])
  const later = structuredClone(s)
  tick(s, s.blender.until - s.time + 0.46)
  const flow = blenderFlow(s)
  assert.equal(flow.inCup + flow.inJar + volume(s.blender.cup), 475)
  const t = restore(JSON.parse(JSON.stringify(s)))
  for (const id of ['接杯架', '冲洗搅拌机', '搅拌机']) act(t, id, 0)
  assert.deepEqual(blenderFlow(t), flow)
  assert.deepEqual(t.hands, [null, null])
  tick(later, 8)
  for (let i = 0; i < 40; i++) tick(t, 0.1)
  for (const b of [later, t]) {
    assert.equal(b.ledger.autoRinses, 1)
    assert.equal(b.blender.dirty, false)
    assert.equal(b.blender.mix, undefined)
    assert.equal(volume(b.blender.cup), 475)
    assert.ok(tasks(b).some((line) => line.includes('接杯架')))
    act(b, '接杯架', 1)
    act(b, '封杯', 1)
    act(b, '出餐', 1)
    assert.equal(b.ledger.flows.售茶, 1400)
  }
})
test('临时抽走底杯保留整缸，手持仍可接回', () => {
  const s = dock()
  act(s, '接杯架', 1)
  tick(s, 6)
  assert.equal(volume(s.blender.mix), 430)
  act(s, '搅拌机', 1)
  tick(s, 1)
  assert.equal(volume(s.hands[1]), 475)
})
for (const reason of ['废签', '珠过期', '瓜过期'])
  test('停机不出料 · ' + reason, () => {
    const s = dock()
    if (reason === '废签') expire(s, 1)
    else
      (reason === '珠过期' ? s.blender.cup : s.blender.mix).until =
        s.blender.until
    tick(s, 7)
    assert.match(standHint(s), /废签|到期|失效/)
    assert.equal(volume(s.blender.mix), 430)
    assert.equal(volume(s.blender.cup), 45)
    act(s, '接杯架', 1)
    assert.equal(s.hands[1].pearls, 1)
  })
test('联机先到先取，不能抢空或复制，脏手不碰杯口', () => {
  const s = room(dock())
  tick(s, 5)
  const grab = (seat) => command(s, seat, { h: 0, id: '接杯架' })
  s.clean.hands[0] = true
  assert.match(grab(0), /洗手/)
  grab(1)
  s.clean.hands[0] = false
  grab(0)
  assert.equal(s.hands[0], null)
  assert.equal(volume(s.partner.hands[0]), 475)
  assert.equal(s.blender.cup, undefined)
})

import { booked } from '../../tools/sim/simulate-slush.mjs'
test('四杯冰沙同一搅打时长，接杯架仅省下离人时的接料时间，离开太久照样化', () => {
  for (const late of [0, 1.5, 3.5, 4, 4.5]) {
    const manual = booked(15, { late })
    const stand = booked(15, { late, stand: true })
    assert.ok(
      Math.abs(manual.staged - stand.staged - 4 * Math.min(late, 0.94)) < 0.001,
    )
    assert.equal(stand.cups, late >= 4 ? 0 : 4)
    assert.equal(manual.cups, late >= 3.5 ? 0 : 4)
  }
})
test('点托架连续倒挂，双人换手抢架和半途读档都只接原杯', () => {
  for (const seat of [0, 1])
    for (const h of [0, 1]) {
      const s = room(prepared())
      act(s, '接杯架', 1)
      assert.equal(guide(s)[0], '接杯架')
      const c = s.hands[0]
      s.hands[0] = null
      ;(seat ? s.partner : s).hands[h] = c
      assert.match(command(s, seat, { id: '接杯架', h }), /顺手/)
      tick(s, 0.81)
      const t = restore(JSON.parse(JSON.stringify(s)))
      command(t, 1 - seat, { id: '接杯架', h })
      tick(t, 0.2)
      assert.deepEqual(t.blender.cup.label, c.label)
      assert.deepEqual([...t.hands, ...t.partner.hands], Array(4).fill(null))
      tick(t, 5)
      assert.equal(volume(t.blender.cup), volume(c))
      assert.equal(t.blender.finished, 1)
    }
})
test('顺手挂杯保护铺珠工序，倒料时撤签仍留在手中', () => {
  const p = ready()
  act(p, '接杯架', 1)
  assert.match(act(p, '接杯架', 0), /铺珠/)
  assert.ok(!p.blender.mix)
  const s = prepared()
  act(s, '接杯架', 1)
  act(s, '接杯架', 0)
  expire(s, 1)
  tick(s, 6)
  assert.ok(s.hands[0].label.void)
  assert.ok(!s.blender.cup && s.blender.mix.blended)
})

test('跟随等待提示不会把接杯架上的杯子反复抽走', () => {
  const s = prepared()
  act(s, '接杯架', 1)
  act(s, '接杯架', 0)
  for (const delta of [0.4, 0.6, 3.2]) {
    tick(s, delta)
    assert.equal(guide(s)[0], null)
  }
  tick(s, 1)
  assert.equal(guide(s)[0], '接杯架')
})
