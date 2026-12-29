import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, act, restore, tick, operate } from '../../src/shop.js'
import { pair, handover } from '../../tools/mixed-sugar.mjs'
import { syrupExpired, syrupDate } from '../../src/syrup.js'
import { room, command } from '../../src/coop.js'

test('首次成功压糖才开封，拆洗和读档都不续期，最后一天仍可压糖', () => {
  let s = fresh()
  act(s, '取杯', 0)
  s.hands[0].tea = 499
  act(s, '糖泵', 0)
  assert.equal(syrupDate(s), '未开封')
  s.hands[0].tea = 0
  act(s, '糖泵', 0)
  assert.match(syrupDate(s), /用至第4天/)
  for (let day = 1; day <= 4; day++) {
    if (day === 4) {
      assert.match(syrupDate(s), /今天到期/)
      act(s, '取杯', 1)
      act(s, '糖泵', 1)
      assert.equal(s.hands[1].sugar, 1)
      act(s, 3, 1)
    }
    if (s.clean.tip === 'dirty') {
      act(s, '糖泵', 1)
      act(s, '洗糖嘴', 1)
      tick(s, 2)
      act(s, '洗糖嘴', 1)
      act(s, '糖泵', 1)
    }
    act(s, '打烊', 1)
    act(s, '次日', 1)
    s = restore(structuredClone(s))
    assert.equal(s.syrup.opened, 1)
  }
  assert.equal(s.day, 5)
  assert.equal(syrupExpired(s), true)
  assert.equal(s.syrup.left, 18)
  assert.equal(s.history[0].replaceSyrup, 18)
  assert.equal(s.history[1].replaceSyrup, undefined)
  assert.equal(s.history[0].flows.过期糖浆, undefined)
})
test('过期糖不进入读签或手压量室，拒绝不收费，重复读档不改日', () => {
  const s = pair()
  s.day = 5
  Object.assign(s.syrup, { opened: 1, left: 6 })
  for (const id of ['读签头', '糖泵']) assert.match(operate(s, id, 1), /过期/)
  assert.equal(s.syrup.left, 6)
  assert.equal(s.ledger.flows.糖浆, undefined)
  assert.equal(s.hands[1].dose, undefined)
  assert.equal(s.clean.tip, undefined)
  delete s.syrup.opened
  restore(s)
  assert.equal(s.syrup.opened, 5)
  s.day = 6
  restore(s)
  assert.equal(s.syrup.opened, 5)
})
test('两席抢换过期瓶只计一次，红瓶读档后不能回灌或拿去加急换糖', () => {
  let s = room()
  s.day = 5
  Object.assign(s.syrup, { opened: 1, left: 7 })
  const use = (seat, id) => command(s, seat, { id, h: 0 })
  for (const seat of [0, 1]) use(seat, '糖瓶架')
  use(1, '糖泵')
  s = room(structuredClone(s))
  assert.match(use(0, '糖泵'), /用完再换/)
  assert.equal(s.partner.hands[0].expired, 7)
  assert.match(use(1, '糖浆交接'), /过期/)
  assert.match(use(1, '糖泵'), /过期/)
  assert.equal(s.syrup.opened, undefined)
  for (const seat of [0, 1]) use(seat, '糖瓶架')
  assert.equal(s.ledger.wasteSugar, 7)
  assert.equal(s.ledger.expiredSyrup, 7)
  assert.equal(s.ledger.flows.过期糖浆, -70)
  assert.deepEqual(s.syrup, { full: 4, empty: 1, left: 20 })
})
test('开奶换糖派工会换掉过期瓶，阿满按两杯的原签补三泵', () => {
  const s = handover()
  Object.assign(s.syrup, { left: 8, opened: s.day - 4 })
  act(s, '店员奶糖', 1)
  tick(s, 35)
  assert.equal(s.staff.served, 2)
  assert.equal(s.ledger.flows.过期糖浆, -80)
  assert.equal(s.syrup.empty, 1)
  assert.equal(s.syrup.left, 17)
  assert.equal(s.syrup.opened, s.day)
})

test('末泵已入量室时另一手可换瓶，第一杯用旧糖，下一杯开新瓶', () => {
  const s = pair()
  s.syrup.left = 1
  s.syrup.opened = 1
  s.day = 2
  act(s, 0, 1)
  act(s, '糖瓶架', 1)
  operate(s, '糖泵', 0)
  assert.ok(s.hands[0].dose)
  assert.equal(s.syrup.left, 0)
  operate(s, '糖泵', 1)
  assert.equal(s.syrup.left, 20)
  assert.equal(s.syrup.opened, undefined)
  act(s, '糖瓶架', 1)
  act(s, 0, 1)
  operate(s, '糖泵', 1)
  assert.equal(s.syrup.opened, 2)
  tick(s, 0.46)
  assert.equal(s.hands[0].sugar, 1)
  assert.ok(!s.hands[1].sugar)
  tick(s, 0.5)
  assert.equal(s.hands[1].sugar, 1)
  assert.equal(s.syrup.left, 19)
  assert.equal(s.ledger.flows.糖浆, -20)
  assert.equal(s.ledger.expiredSyrup, undefined)
})
