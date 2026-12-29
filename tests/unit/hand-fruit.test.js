import * as T from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
import { receiveFruit, tipBasin } from '../../src/batch-view.js'

function ready(h = 0) {
  const s = fresh()
  s.prep.catchDates = [40, 120]
  act(s, '接瓜盒', h)
  s.hands[1 - h] = { ...cup(), until: 29 }
  return s
}
test('两手端接瓜盒分给手中杯，中途存档再扫台面，期限取短，份数守恒', () => {
  for (const h of [0, 1]) {
    let s = ready(h)
    assert.match(act(s, '手中加瓜', h), /鲜瓜/)
    tick(s, 0.12)
    s = restore(JSON.parse(JSON.stringify(s)))
    const c = s.hands[1 - h]
    assert.equal(c.until, 29)
    assert.equal(c.dropFruit.pad, '手中')
    act(s, '手中加瓜', h)
    assert.deepEqual(s.hands[h].dates, [120])
    s.slots[3] = cup()
    act(s, 3, h)
    assert.equal(s.slots[3].until, 120)
    assert.equal(s.hands[h].count, 0)
    assert.equal(s.hands[h].tip.from, undefined)
    act(s, '接瓜盒', h)
    assert.equal(s.hands[h], null)
  }
})
test('杯口不洁、封杯、过期、满杯和另一手正忙都不能扣瓜', () => {
  for (const change of [
    { tainted: true },
    { lid: true },
    { until: 0 },
    { stale: true },
    { tea: 401 },
    { fruit: true },
    { atBlender: true },
    { dose: { field: 'milk', start: 0 } },
    { tool: '五连杯' },
  ]) {
    const s = ready()
    Object.assign(s.hands[1], change)
    act(s, '手中加瓜', 0)
    assert.deepEqual(s.hands[0].dates, [40, 120])
    assert.equal(s.hands[1].dropFruit, undefined)
  }
  for (const h of [0, 1]) {
    const s = ready()
    s.clean.hands[h] = true
    assert.match(act(s, '手中加瓜', 0), /洗手/)
  }
  const s = ready()
  s.hands[1] = cup()
  s.time = 40
  assert.match(act(s, '手中加瓜', 0), /到期/)
  assert.equal(s.hands[0].count, 2)
})
test('联机搭档端瓜不占主手杯位，重复按键不会多扣', () => {
  const s = room(ready())
  s.partner.hands = s.hands
  s.hands = [null, cup()]
  for (let i = 0; i < 2; i++) command(s, 1, { id: '手中加瓜', h: 0 })
  assert.equal(s.partner.hands[1].fruit, true)
  assert.equal(s.partner.hands[0].count, 1)
  assert.equal(s.hands[1].fruit, false)
})
test('转身、俯仰时两侧盆口都在杯口上方，盆缘投影在杯内', () => {
  for (const h of [0, 1]) {
    const s = ready(h)
    act(s, '手中加瓜', h)
    tick(s, 0.12)
    const cam = new T.PerspectiveCamera(),
      from = new T.Group(),
      to = new T.Group()
    cam.add(from, to)
    for (const pitch of [-1, -0.43, 0, 0.55])
      for (const yaw of [0, 1.4, Math.PI]) {
        cam.rotation.set(pitch, yaw, 0, 'YXZ')
        const side = h ? 1 : -1
        tipBasin(cam, from, s.hands[h], side, s)
        receiveFruit(cam, to, s.hands[1 - h], 1 - h, s)
        const edge = from.localToWorld(new T.Vector3(-side * 0.138, 0.099, 0))
        const rim = to.localToWorld(new T.Vector3(0, 0.278, 0))
        assert.ok(edge.y > rim.y)
        assert.ok(Math.hypot(edge.x - rim.x, edge.z - rim.z) < 0.088)
      }
  }
})
