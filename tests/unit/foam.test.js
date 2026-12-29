import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { foamLeft, foamHint, shakeCount, teaTarget } from '../../src/drinks.js'
import { guide } from '../../src/guide.js'
import { bayHint, refreshPocket, returnedPocket } from '../../src/packing.js'
function order() {
  const s = fresh()
  s.book.locals = 9
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].drink, 'foam')
  s.tea = 1500
  s.teaDate = 130
  for (const id of ['取杯', '标签机', '糖泵', 1, '茶阀']) act(s, id, 0)
  tick(s, 4.125)
  act(s, '茶阀', 0)
  act(s, 1, 0)
  assert.equal(teaTarget(s.hands[0]), 330)
  return s
}
import { lid, shake, earnClass } from '../../tools/sim/simulate-foam.mjs'
test('手摇中断散泡，满泡读档、消泡提醒、原杯重摇收款，不延长茶底期限', () => {
  let s = order()
  lid(s)
  shake(s, 3)
  tick(s, 3.01)
  assert.equal(shakeCount(s.hands[0], s.time), 0)
  shake(s)
  s = restore(JSON.parse(JSON.stringify(s)))
  const c = s.hands[0]
  assert.ok(Math.abs(foamLeft(c, s.time) - 30) < 1e-8)
  tick(s, 30.01)
  assert.match(foamHint(c, s.time), /重新摇/)
  assert.match(act(s, '出餐', 0), /泡沫/)
  assert.ok(!c.tainted)
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.served, 0)
  shake(s)
  assert.equal(c.until, 130)
  act(s, '出餐', 0)
  assert.equal(s.ledger.flows.售茶, 600)
  assert.equal(s.ledger.flows.糖浆, -10)
  assert.equal(s.book.people.一中小周.drink, 'foam')
})
test('消泡可救，错糖照常退杯，过期重摇仍不能交付', () => {
  for (const wrong of [false, true]) {
    const s = order()
    if (wrong) act(s, '糖泵', 0)
    else s.hands[0].until = s.time + 0.1
    lid(s)
    shake(s)
    assert.match(act(s, '出餐', 0), wrong ? /糖量不对/ : /回收/)
    assert.equal(s.served, 0)
  }
})
test('摇茶机接手半杯，按实际完成时刻起算，无论大步或逐帧，消泡取下可再夹', () => {
  const s = order()
  s.money = 100
  act(s, '摇茶机', 1)
  lid(s)
  shake(s, 2)
  const t = s.time
  act(s, 11, 0)
  assert.equal(s.shaker.jobs[11].needed, 2)
  tick(s, 0.28)
  const b = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 32)
  for (let i = 0; i < 320; i++) tick(b, 0.1)
  for (const state of [s, b]) {
    const c = state.slots[11]
    assert.ok(Math.abs(c.foamUntil - t - 30.52) < 1e-7)
    assert.equal(shakeCount(c, state.time), 0)
    act(state, 11, 0)
    act(state, 12, 0)
    tick(state, 1.05)
    assert.equal(state.shaker.finished, 2)
    act(state, 12, 0)
    act(state, '出餐', 0)
    assert.equal(state.served, 1)
  }
})
test('整袋在取餐位消泡，核对员留袋，提回重摇后照常收款', () => {
  const s = order()
  s.book.queue[0].pickupAt = s.time + 32
  lid(s)
  shake(s)
  for (const id of ['打包袋', '甲位']) act(s, id, 1)
  act(s, '甲位', 0)
  assert.match(bayHint(s, '甲位'), /重摇/)
  tick(s, 36)
  assert.match(s.bays.甲位.problem, /泡沫/)
  act(s, '甲位', 1)
  act(s, '袋内取放', 1)
  shake(s)
  act(s, '甲位', 1)
  act(s, '甲位', 0)
  tick(s, 3.1)
  assert.equal(s.served, 1)
})
test('阿满等预订临近再加冰封杯摇茶，按核单计钱', () => {
  const s = order()
  s.book.queue[0].pickupAt = s.time + 48
  for (const id of [8, '请店员', '店员装袋']) act(s, id, 0)
  tick(s, 34)
  assert.ok(s.slots[8])
  tick(s, 13)
  assert.ok(s.bays.甲位.cups[0].foamUntil > s.time)
  assert.equal(s.served, 0)
  tick(s, 4.1)
  assert.equal(s.served, 1)
})
test('四日复购，手工和阿满都能踩准取件时间，单袋营业额只够发工资', () => {
  const solo = earnClass(false).history[0],
    team = earnClass(true).history[0]
  assert.equal(solo.net - team.net, 2400)
  assert.equal(solo.net, 1091)
  assert.equal(team.net, -1309)
  assert.match(team.quote, /24 块，正好够发阿满/)
  assert.doesNotMatch(solo.quote, /阿满/)
})

test('前三班只做一中小周的小单，自动补满与按需烧水跨过当班工资门槛', () => {
  const full = earnClass(false, false).history[0]
  const saved = earnClass(false, true).history[0]
  assert.equal(full.opening, 2396)
  assert.equal(saved.opening, 2516)
  assert.equal(full.flows.烧水费, -64)
  assert.equal(saved.flows.烧水费, -24)
  assert.equal(full.cups, saved.cups)
})

test('同袋四杯按核单时刻找消泡杯，抽中间一杯重摇后不动其余三杯', () => {
  const s = order()
  const o = s.book.queue[0]
  o.qty = o.left = 4
  o.pickupAt = s.time + 6
  lid(s)
  shake(s)
  const c = s.hands[0]
  s.hands[0] = null
  act(s, '打包袋', 1)
  const bag = s.hands[1]
  for (let n = 1; n <= 4; n++) {
    const copy = structuredClone(c)
    copy.label.n = n
    if (n === 2) copy.foamUntil = o.pickupAt + 3
    bag.cups.push(copy)
  }
  act(s, '袋内取放', 1)
  assert.equal(s.hands[0].label.n, 2)
  assert.deepEqual(
    bag.cups.map((x) => x.label.n),
    [1, 3, 4],
  )
  const before = s.hands[0].foamUntil
  shake(s, 3)
  assert.equal(s.hands[0].foamUntil, before)
  shake(s, 1)
  assert.equal(s.hands[0].foamUntil, s.time + 30)
  assert.equal(s.hands[0].until, c.until)
  act(s, '袋内取放', 1)
  act(s, '甲位', 1)
  tick(s, 10)
  assert.equal(s.served, 4)
})

import { foamDepth } from '../../src/drinks.js'
import { shakerHint, shakerLight } from '../../src/shaker.js'
test('薄泡补摇中断后仍能看见原泡层，零散小泡在三秒内回落', () => {
  const s = order()
  lid(s)
  shake(s, 2)
  let c = s.hands[0]
  assert.equal(foamDepth(c, s.time), 0.014)
  tick(s, 2)
  assert.ok(Math.abs(foamDepth(c, s.time) - 0.007) < 1e-8)
  tick(s, 1.1)
  assert.equal(foamDepth(c, s.time), 0)
  shake(s)
  assert.equal(foamDepth(c, s.time), 0.04)
  tick(s, 20.1)
  shake(s, 1)
  const end = c.foamUntil
  tick(s, 3.1)
  assert.ok(foamDepth(c, s.time) > 0)
  assert.equal(c.foamUntil, end)
  tick(s, 7)
  assert.equal(foamDepth(c, s.time), 0)
})
test('带压盖头的机座不会把已消泡的杯子报绿，重夹能恢复，茶底到期优先', () => {
  let s = order()
  s.money = 120
  act(s, '摇茶机', 1)
  act(s, '装压盖', 1)
  assert.ok(s.shaker.feed)
  lid(s)
  act(s, 11, 0)
  assert.equal(shakerLight(s, 11), 'busy')
  tick(s, 1.1)
  assert.equal(shakerLight(s, 11), 'ready')
  tick(s, 20)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(shakerLight(s, 11), 'thin')
  assert.match(shakerHint(s, 11), /薄泡/)
  tick(s, 10)
  assert.equal(shakerLight(s, 11), 'flat')
  assert.match(shakerHint(s, 11), /重放/)
  act(s, 11, 0)
  act(s, 11, 0)
  tick(s, 1.1)
  assert.equal(shakerLight(s, 11), 'ready')
  s.slots[11].until = s.time
  assert.equal(shakerLight(s, 11), 'reject')
})
test('取餐牌按实物袋孔找薄泡，核单退回读档后仍可只抽问题杯', () => {
  let s = order()
  const o = s.book.queue[0]
  o.qty = o.left = 4
  o.pickupAt = s.time + 6
  lid(s)
  shake(s)
  const c = s.hands[0]
  s.hands[0] = null
  act(s, '打包袋', 1)
  const bag = s.hands[1]
  for (let n = 1; n <= 4; n++) {
    const copy = structuredClone(c)
    Object.assign(copy.label, { n, qty: 4 })
    if (n === 2) copy.foamUntil = o.pickupAt + 2
    bag.cups.push(copy)
  }
  bag.pockets = [1, 3, 0, 2]
  act(s, '甲位', 1)
  const original = bag.cups[0].foamUntil
  bag.cups[0].foamUntil = o.pickupAt + 2.5
  assert.equal(refreshPocket(s, '甲位')?.slot, 3)
  bag.cups[0].foamUntil = original
  tick(s, 10)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '甲位', 1)
  act(s, '乙位', 1)
  assert.equal(returnedPocket(s, '乙位')?.number, 2)
  act(s, '抽乙位1', 0)
  assert.equal(returnedPocket(s, '乙位')?.slot, 3)
  act(s, '乙位', 0)
  act(s, '乙位', 1)
  act(s, '甲位', 1)
  const retry = returnedPocket(s, '甲位')
  assert.equal(retry?.kind, 'foam')
  assert.equal(retry.slot, 3)
  assert.match(guide(s)[1], /抽 2 号杯/)
  act(s, retry.action, 0)
  assert.equal(s.hands[0].label.n, 2)
  assert.ok(!s.bays.甲位.rework)
  shake(s)
  act(s, '甲位', 0)
  tick(s, 3.1)
  assert.equal(s.served, 4)
})
