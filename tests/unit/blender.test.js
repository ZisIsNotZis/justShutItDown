import { teaDemandMl } from '../../src/tea-plan.js'
import { blenderFlow, strokeTime } from '../../src/blender.js'
import { room, command } from '../../src/coop.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { prepared } from '../../tools/velvet-fixture.mjs'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { ingredientError, volume } from '../../src/drinks.js'
import { fruitShortfall } from '../../src/staff-fruit.js'
import { resetStations } from '../../src/simulate-prep.js'
import { guide } from '../../src/guide.js'
import { closingGuide } from '../../src/closing-guide.js'
import { tasks } from '../../src/hygiene.js'
test('从洗瓜小茶包到交付绵瓜，搅打中读档，洗缸才能打烊，设备隔日保留', () => {
  let s = prepared()
  const c = s.hands[0]
  assert.equal(c.label.drink, 'velvet')
  assert.equal(c.hits, 0)
  assert.equal(s.melon, 4)
  assert.equal(s.tea, 850)
  assert.equal(guide(s)[0], '搅拌机')
  act(s, '搅拌机', 0)
  assert.deepEqual(c.label, s.hands[0].label)
  assert.equal(volume(s.hands[0]), 0)
  assert.equal(volume(s.blender.mix), volume(c))
  assert.ok(!s.blender.mix.label)
  tick(s, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '冲洗搅拌机', 1)
  assert.ok(s.blender.mix)
  tick(s, 4)
  assert.equal(guide(s)[0], '搅拌机')
  act(s, '搅拌机', 0)
  tick(s, 1)
  assert.equal(volume(s.hands[0]), volume(c))
  assert.equal(s.hands[0].until, c.until)
  assert.equal(guide(s)[0], '封杯')
  act(s, '封杯', 0)
  act(s, '出餐', 0)
  assert.equal(s.ledger.flows.售茶, 1300)
  assert.equal(s.ledger.flows.设备, -7600)
  resetStations(s)
  assert.deepEqual(tasks(s), ['冲洗搅拌机'])
  assert.equal(closingGuide(s)[0], '冲洗搅拌机')
  act(s, '打烊', 0)
  assert.notEqual(s.phase, 'closed')
  act(s, '搅拌机', 1)
  tick(s, 2)
  assert.deepEqual(tasks(s), ['搅拌缸清洗消毒'])
  assert.equal(closingGuide(s)[0], '冲洗搅拌机')
  act(s, '冲洗搅拌机', 1)
  tick(s, 8)
  assert.equal(s.ledger.dairyCycles, 1)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.equal(s.blender.finished, 1)
})
test('设备买不起不能启用，机旁下架保留已贴签，搅拌与摇匀无法互换', () => {
  const poor = fresh()
  act(poor, '搅拌机', 0)
  assert.ok(!poor.blender)
  const s = prepared()
  act(s, '下架velvet', 1)
  const c = s.hands[0]
  assert.match(ingredientError({ ...c, hits: 4, shakes: 4 }, c.label), /打绵/)
  act(s, '搅拌机', 0)
  s.melon = 0
  s.fruitDates = []
  assert.equal(fruitShortfall(s), 0)
  tick(s, 4)
  act(s, '搅拌机', 0)
  tick(s, 1)
  assert.match(ingredientError(s.hands[0], { ...c.label, drink: 'pink' }), /糊/)
  assert.equal(ingredientError(s.hands[0], c.label), '')
})
test('缸内过期，不能靠搅打续期，空手弃料记茶和瓜一次', () => {
  const s = prepared()
  s.hands[0].until = s.time + 1
  act(s, '搅拌机', 0)
  tick(s, 4)
  assert.equal(guide(s)[0], '冲洗搅拌机')
  act(s, '冲洗搅拌机', 1)
  act(s, '冲洗搅拌机', 1)
  assert.equal(s.ledger.wasteFruit, 1)
  assert.equal(s.ledger.wasteTea, 150)
  assert.ok(!s.blender.mix)
})
test('可换另一只干净空杯接，装料杯和脏手不能抢走，不能重复接回', () => {
  const s = prepared()
  act(s, '搅拌机', 0)
  act(s, '取杯', 1)
  tick(s, 4)
  s.clean.hands[1] = true
  act(s, '搅拌机', 1)
  assert.ok(s.blender.mix)
  act(s, 3, 1)
  act(s, '清洗站', 1)
  act(s, 3, 1)
  act(s, '加瓜', 0)
  act(s, '搅拌机', 0)
  assert.ok(s.blender.mix)
  act(s, '搅拌机', 1)
  tick(s, 1)
  assert.ok(s.hands[1].blended)
  assert.ok(!s.hands[1].label)
  act(s, '搅拌机', 0)
  assert.ok(!s.hands[0].blended)
})
test('搅拌缸半程存档，出入两趟逐帧守恒，持杯手不能丢杯或双放', () => {
  let s = prepared()
  const total = volume(s.hands[0])
  for (const out of [false, true]) {
    act(s, '搅拌机', 0)
    let last = out ? 0 : total
    for (let i = 1; i < 47; i++) {
      tick(s, 0.02)
      const f = blenderFlow(s)
      assert.equal(f.out, out)
      assert.ok(Math.abs(f.inJar + f.inCup - total) < 1e-8)
      assert.ok(out ? f.inCup >= last : f.inCup <= last)
      last = f.inCup
      if (i === 24) {
        assert.ok(last > 150 && last < 280)
        s = restore(JSON.parse(JSON.stringify(s)))
        assert.deepEqual(blenderFlow(s), f)
        for (const id of ['封杯', '倒掉', 4, '标签机', '双放3'])
          assert.match(act(s, id, 0), /搅拌机/)
        act(s, '冲洗搅拌机', 1)
        assert.deepEqual(blenderFlow(s), f)
      }
    }
    tick(s, 0.02)
    assert.ok(!s.hands[0].atBlender)
    if (!out) tick(s, 3)
  }
  assert.equal(volume(s.hands[0]), total)
  assert.equal(s.blender.finished, 1)
  assert.equal(s.blender.dirty, true)
})
test('客席倒料期间另一只手可以拿杯，主机无法截流，跨帧归还给客席原杯', () => {
  const s = room(prepared())
  s.partner.hands[0] = s.hands[0]
  s.hands[0] = null
  const use = (seat, id, h = 0) => command(s, seat, { id, h })
  use(1, '搅拌机')
  s.positions[1].x = 0
  use(1, '取杯', 1)
  use(0, '取杯')
  assert.ok(s.partner.hands[1])
  tick(s, 0.5)
  use(0, '搅拌机')
  assert.equal(s.hands[0].tea, 0)
  tick(s, 3 + strokeTime - 0.5)
  assert.equal(s.blender.finished, 1)
  use(1, '搅拌机')
  tick(s, 0.4)
  use(0, '搅拌机')
  assert.match(use(1, '分茶手中', 1), /搅拌机/)
  tick(s, 12)
  assert.equal(s.hands[0].tea, 0)
  assert.equal(s.partner.hands[0].tea, 150)
  assert.equal(s.partner.hands[0].label.drink, 'velvet')
  assert.equal(s.blender.finished, 1)
})
test('一缸只对应一个杯号，另一人预备底杯，接杯架优先，出料读档后仍抵扣', () => {
  let s = room(prepared())
  act(s, '接杯架', 1)
  const o = s.book.queue[0]
  s.book.queue.push({ ...o, id: 99 })
  act(s, '取杯', 1)
  s.partner.hands[0] = { ...s.hands[1], label: { ...s.hands[0].label, id: 99 } }
  s.hands[1] = null
  const needs = () => s.book.queue.map((t) => teaDemandMl(s, t))
  assert.deepEqual(needs(), [0, 150])
  act(s, '搅拌机', 0)
  assert.deepEqual(needs(), [0, 150])
  tick(s, 1)
  ;[s.hands[0], s.partner.hands[0]] = [s.partner.hands[0], s.hands[0]]
  assert.deepEqual(needs(), [0, 150])
  act(s, '接杯架', 0)
  assert.deepEqual(needs(), [150, 0])
  tick(s, 3)
  assert.ok(s.blender.flow.out)
  s = room(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(needs(), [150, 0])
  tick(s, 1)
  assert.ok(s.blender.cup.blended)
  assert.deepEqual(needs(), [150, 0])
  act(s, '接杯架', 0)
  assert.deepEqual(needs(), [150, 0])
})
test('最后一杯用光主桶，搅打和接杯期间不多取干包，冰沙化掉重新备茶', () => {
  const s = prepared('slush')
  s.hands.reverse()
  s.money = 300
  for (const id of [
    '接杯架',
    '自动提篮',
    '装预投仓',
    '请备料员',
    '店员备瓜',
    '店员管茶',
  ])
    act(s, id, 0)
  assert.ok(s.blender.stand && s.loader)
  s.hands.reverse()
  s.tea = 0
  for (let i = 0; i < 3; i++) act(s, '加冰', 0)
  act(s, '搅拌机', 0)
  tick(s, 1)
  act(s, '接杯架', 0)
  tick(s, 7)
  assert.ok(s.blender.cup.blended)
  assert.equal(teaDemandMl(s), 0)
  assert.equal(s.prepper.teaLoaded, undefined)
  tick(s, s.blender.cup.slushUntil - s.time + 0.1)
  assert.equal(teaDemandMl(s), 150)
  tick(s, 10)
  assert.equal(s.prepper.teaLoaded, 1)
})

test('倒入搅拌缸后即使揭掉标签，接料杯也不能退回新杯架', () => {
  const s = prepared()
  act(s, '搅拌机', 0)
  tick(s, 1)
  act(s, '标签机', 0)
  assert.ok(!s.hands[0].label)
  assert.match(act(s, '取杯', 0), /新空杯/)
  assert.ok(s.hands[0])
})
