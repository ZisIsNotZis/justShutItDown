import { teaDemandMl } from '../../src/tea-plan.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { ready } from '../../tools/pearl-velvet.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { volume, pearlDeadline } from '../../src/drinks.js'
import { guide } from '../../src/guide.js'
import { blenderFlow } from '../../src/blender.js'
for (const during of [true, false])
  test(
    '珍珠绵瓜收入、余珠和茶底期限守恒 · ' + (during ? '边打边铺' : '接回再加'),
    () => {
      let s = ready()
      const use = (id) => act(s, id, 0)
      assert.equal(s.hands[0].label.drink, 'pearlVelvet')
      assert.equal(guide(s)[0], '搅拌机')
      const end = s.hands[0].until
      use('搅拌机')
      tick(s, 1.1)
      assert.equal(guide(s)[0], '珍珠锅')
      if (during) use('珍珠锅')
      tick(s, 3)
      use('搅拌机')
      tick(s, 0.46)
      s = restore(JSON.parse(JSON.stringify(s)))
      const f = blenderFlow(s)
      assert.equal(f.base, during ? 45 * 0.0004 : 0)
      assert.equal(f.inJar + f.inCup, 430)
      tick(s, 0.6)
      if (!during) {
        assert.equal(guide(s)[0], '珍珠锅')
        use('珍珠锅')
      }
      assert.equal(s.kitchen.pot.left, 5)
      assert.equal(
        s.hands[0].until,
        Math.min(end, pearlDeadline(s.kitchen.pot)),
      )
      assert.equal(volume(s.hands[0]), 475)
      use('封杯')
      use('出餐')
      assert.equal(s.ledger.flows.售茶, 1400)
      assert.equal(s.blender.register.sales, 1400)
    },
  )
test('不绞珍珠，满杯拒接，缸内原料和两勺珍珠各留原处', () => {
  const s = ready()
  act(s, '珍珠锅', 0)
  assert.match(act(s, '搅拌机', 0), /珍珠别进缸/)
  assert.equal(s.blender.mix, undefined)
  assert.equal(guide(s)[0], '倒掉')
  const b = ready()
  act(b, '搅拌机', 0)
  tick(b, 4)
  act(b, '珍珠锅', 0)
  act(b, '珍珠锅', 0)
  assert.match(act(b, '搅拌机', 0), /装不下/)
  assert.equal(volume(b.blender.mix), 430)
  assert.equal(b.hands[0].pearls, 2)
  assert.equal(b.blender.flow, undefined)
})
test('先到期的珍珠不能用新鲜绵瓜续命', () => {
  const s = ready()
  act(s, '搅拌机', 0)
  tick(s, 4)
  s.kitchen.pot.end -= 60
  act(s, '珍珠锅', 0)
  const due = s.hands[0].until
  assert.ok(due < s.blender.mix.until)
  act(s, '搅拌机', 0)
  tick(s, 1)
  assert.equal(s.hands[0].until, due)
})
test('新菜单默认下架，旧档恢复不会自动接珍珠绵瓜，主动开卖后读档保留', () => {
  let s = ready()
  delete s.book.off.pearlVelvet
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(s.book.off.pearlVelvet, true)
  act(s, '上架pearlVelvet', 1)
  assert.equal(
    restore(JSON.parse(JSON.stringify(s))).book.off.pearlVelvet,
    false,
  )
})

test('双份绵瓜在接料途中存档，保留两份杯底珠与原茶期限', () => {
  let s = ready(55)
  const use = (id) => act(s, id, 0)
  const until = s.hands[0].until
  assert.equal(s.hands[0].tea, 85)
  use('搅拌机')
  tick(s, 1.1)
  for (const n of [1, 2]) {
    assert.equal(guide(s)[0], '珍珠锅')
    use('珍珠锅')
    assert.equal(s.hands[0].pearls, n)
    assert.equal(teaDemandMl(s), 0)
  }
  tick(s, 3)
  use('搅拌机')
  tick(s, 0.46)
  s = restore(JSON.parse(JSON.stringify(s)))
  const f = blenderFlow(s)
  assert.equal(f.base, 90 * 0.0004)
  assert.equal(f.inJar + f.inCup, 385)
  tick(s, 0.6)
  assert.equal(volume(s.hands[0]), 475)
  assert.equal(s.hands[0].until, Math.min(until, pearlDeadline(s.kitchen.pot)))
  use('封杯')
  use('出餐')
  assert.equal(s.ledger.flows.售茶, 1500)
  assert.equal(s.blender.register.sales, 1500)
})

for (const route of ['手接', '架接', '阿满补珠', '各舀一勺'])
  test('搅打和自动锅合在一杯只记一次交付 · ' + route, () => {
    const split = route === '各舀一勺'
    const staffed = split || route === '阿满补珠'
    let s = ready(split ? 55 : undefined, true)
    const use = (id) => act(s, id, 0)
    if (route !== '手接') act(s, '接杯架', 1)
    if (staffed) {
      act(s, '请店员', 1)
      act(s, '接杯区域', 1)
      s.pearlLessons = { [split ? 2 : 1]: { day: 1, id: 1, cup: 1 } }
      s.staff.portionDuty = true
    }
    use('搅拌机')
    tick(s, 1.1)
    if (split) use('珍珠锅')
    if (staffed) assert.match(guide(s)[1], /阿满接走/)
    else use('珍珠锅')
    if (route !== '手接') use('接杯架')
    tick(s, 3)
    if (route === '手接') use('搅拌机')
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 1.1)
    if (route === '架接') use('接杯架')
    if (staffed) tick(s, 25)
    else {
      use('封杯')
      use('出餐')
    }
    const log = s.ledger.machineLog
    assert.equal(log.sold, 1, s.msg)
    assert.equal(s.kitchen.pot.left, split ? 4 : 5)
    if (staffed) assert.equal(s.ledger.staffPearls, 1)
    for (const name of [
      '珍珠搅拌器',
      '珍珠提篮器',
      '搅拌机',
      ...(route === '手接' ? [] : ['接杯架']),
    ]) {
      assert.equal(log.rows[name].touched, 1, name)
      assert.equal(log.rows[name].sold, 1, name)
    }
  })

test('双份绵瓜用成品示范，空接料杯和少珠杯都不能教', () => {
  const s = ready(55, true)
  act(s, '请店员', 1)
  const use = (id) => act(s, id, 0)
  use('搅拌机')
  tick(s, 1.1)
  use('珍珠锅')
  use('店员奶糖')
  assert.ok(!s.pearlLessons)
  use('珍珠锅')
  use('店员奶糖')
  assert.ok(!s.pearlLessons)
  tick(s, 3)
  use('搅拌机')
  tick(s, 1.1)
  use('店员奶糖')
  assert.deepEqual(s.ledger.portionLessons, [2], s.msg)
  assert.ok(s.staff.portionDuty)
  use('封杯')
  use('出餐')
  assert.equal(s.ledger.machineLog.sold, 1)
})
