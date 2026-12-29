import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
function start() {
  const s = fresh()
  s.book.locals = 10
  for (const id of ['下架melon', '接单开关']) act(s, id, 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  for (let i = 8; i < 10; i++) {
    act(s, '取杯', 0)
    Object.assign(s.hands[0], { tea: 380, until: 150 })
    act(s, '标签机', 0)
    act(s, i, 0)
  }
  act(s, '请店员', 0)
  act(s, '店员装袋', 0)
  return s
}
test('装袋途中读档，骑手核完才收款', () => {
  let s = start()
  for (let i = 0; i < 100 && !s.staff.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[0]?.tool, '打包袋')
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 70 - s.time)
  assert.equal(s.staff.packed, 2)
  assert.equal(s.bays.甲位.straws, 2)
  assert.ok(s.bays.甲位.sealed)
  assert.equal(s.money, 5.15)
  assert.equal(s.bays.甲位.cups.length, 2)
  tick(s, 1.1)
  assert.equal(s.money, 13.15)
  assert.equal(s.bays.甲位, null)
})
test('玩家抢先放袋，退多拿的空袋，玩家接走半袋时不拆单', () => {
  const s = start()
  while (!s.staff.hands[0] && s.time < 39) tick(s, 0.1)
  act(s, '打包袋', 0)
  act(s, '乙位', 0)
  while (!s.staff.packed && s.time < 45) tick(s, 0.1)
  act(s, '乙位', 0)
  tick(s, 6)
  assert.equal(s.money, 5.15)
  assert.equal(s.staff.packed, 1)
  assert.ok(s.slots[9])
  act(s, '甲位', 0)
  tick(s, 8)
  assert.equal(s.bays.甲位.cups.length, 2)
})
test('取餐位全满或茶撑不到取件时保留原杯', () => {
  const s = start()
  for (const id of ['甲位', '乙位']) {
    act(s, '打包袋', 0)
    act(s, id, 0)
    s.bays[id].cups.push({ label: { id: 99 } })
  }
  tick(s, 6)
  assert.match(s.staff.task, /腾取餐位/)
  act(s, '甲位', 0)
  s.slots[8].until = 70
  tick(s, 10)
  assert.equal(s.staff.packed, 1)
  assert.equal(s.slots[8].lid, false)
})
import { earnBooking } from '../../tools/sim/simulate-regular.mjs'
test('提前摇匀装好老客四杯，取件前不计交付', () => {
  const s = earnBooking()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  const o = s.book.queue[0]
  act(s, '制冰机', 0)
  act(s, '加冰', 0)
  for (let i = 8; i < 12; i++) {
    act(s, '取杯', 0)
    Object.assign(s.hands[0], { tea: 220, milk: 130, sugar: 1, until: 150 })
    act(s, '标签机', 0)
    act(s, i, 0)
  }
  act(s, '请店员', 0)
  act(s, '店员装袋', 0)
  tick(s, o.pickupAt - s.time - 0.1)
  assert.equal(s.staff.packed, 4)
  assert.equal(s.served, 0)
  tick(s, 3.2)
  assert.equal(s.served, 4)
})
test('同单袋被搭档拿走，跳过更急的外卖继续交现场杯', () => {
  const s = start()
  while (!s.staff.packed && s.time < 45) tick(s, 0.1)
  s.partner = { hands: [s.bays.甲位, null], dirty: [false, false] }
  s.bays.甲位 = null
  s.book.queue.push({
    ...s.book.queue[0],
    id: 22,
    riderAt: null,
    guest: '现场客',
    qty: 1,
    left: 1,
    due: 198,
  })
  s.slots[10] = { ...s.slots[9], label: { ...s.slots[9].label, id: 22, n: 1 } }
  tick(s, 9)
  assert.equal(s.staff.served, 1)
  assert.ok(s.slots[9])
  assert.equal(s.staff.packed, 1)
})
test('甲位正中被挡，空袋可换乙位，两杯只新取一个袋', () => {
  for (const prepared of [true, false]) {
    const s = start()
    if (prepared) {
      act(s, '打包袋', 0)
      act(s, '甲位', 0)
    }
    const before = s.money
    tick(s, 24, { x: 3.47, z: 1.12 })
    assert.equal(s.staff.packed, 2)
    assert.equal(s.bays.乙位.cups.length, 2)
    assert.equal(s.bays.甲位?.cups.length ?? 0, 0)
    assert.equal(s.money, before - 0.25)
  }
})
test('甲位已有半袋，两侧都够不到就等，不另开袋；挪半步后从侧面补齐', () => {
  let s = start()
  while (!s.staff.packed && s.time < 45) tick(s, 0.1)
  tick(s, 1)
  const before = s.money
  tick(s, 9, { x: 3.47, z: 1.12 })
  assert.equal(s.staff.task, '借过一下！')
  assert.equal(s.bays.甲位.cups.length, 1)
  assert.equal(s.bays.乙位, null)
  s = restore(JSON.parse(JSON.stringify(s)))
  const p = { x: 3.6, z: 0.88 }
  for (let i = 0; i < 80 && s.staff.packed < 2; i++) {
    tick(s, 0.1, p)
    assert.ok(Math.hypot(s.staff.x - p.x, s.staff.z - p.z) >= 0.49 - 1e-7)
  }
  assert.equal(s.staff.packed, 2)
  assert.ok(Math.abs(s.staff.x - 3.08) < 1e-6)
  assert.equal(s.bays.甲位.cups.length, 2)
  assert.equal(s.money, before)
  assert.equal(s.bays.乙位, null)
})
test('阿满不能从空架取袋，补货后继续封袋，只扣一次', () => {
  const s = start()
  s.bagStock = { left: 0, eta: 9 }
  tick(s, 8)
  assert.equal(s.ledger.flows.打包袋, undefined)
  assert.equal(s.bagStock.left, 0)
  tick(s, 70 - s.time)
  assert.equal(s.staff.packed, 2)
  assert.equal(s.ledger.flows.打包袋, -25)
  assert.ok(s.bays.甲位.sealed)
  assert.equal(s.bagStock.left, 19)
})

test('阿满从空盒换十支，装两支后封签，余管和本班支出读档不变', () => {
  let s = start()
  s.strawBins = { 甲位: 0, 乙位: 7 }
  tick(s, 70 - s.time)
  assert.equal(s.bays.甲位?.straws, 2)
  assert.equal(s.bays.甲位?.sealed, true)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(s.strawBins, { 甲位: 8, 乙位: 7 })
  assert.deepEqual(s.ledger.strawSupply, { used: 2, packs: 1 })
  assert.equal(s.ledger.flows.独立吸管, -30)
  tick(s, 1.1)
  assert.equal(s.served, 2)
  assert.equal(s.money, 12.85)
  const close = act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', close)
  act(s, '次日', 0)
  assert.deepEqual(s.strawBins, { 甲位: 8, 乙位: 7 })
  assert.equal(s.ledger.strawSupply, undefined)
  assert.deepEqual(s.history[0].strawSupply, { used: 2, packs: 1 })
  assert.equal(s.history[0].flows.独立吸管, -30)
})
test('两袋都空，阿满把普通茶装进乙位，甲位保冷留给冰沙', () => {
  const s = start()
  for (const id of ['打包袋', '制冰机', '甲位', '打包袋', '乙位']) act(s, id, 0)
  tick(s, 38)
  assert.equal(s.bays.甲位.cups.length, 0)
  assert.equal(s.bays.乙位.cups.length, 2)
  assert.ok(s.bays.乙位.sealed)
})
test('骑手袋里一杯会在核单时到期，阿满留出封签，换杯后继续', () => {
  const s = start()
  const o = s.book.queue[0]
  while (!s.bays.甲位?.cups.length && s.time < 50) tick(s, 0.1)
  const bag = s.bays.甲位
  bag.cups[0].until = o.riderAt + 3
  tick(s, 12)
  assert.equal(bag.cups.length, 2)
  assert.equal(bag.straws, 2)
  assert.ok(!bag.sealed)
  act(s, '抽甲位0', 0)
  assert.ok(!bag.torn)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  tick(s, 1)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], { tea: 380, until: 150 })
  act(s, '封杯', 0)
  act(s, '甲位', 0)
  tick(s, 6)
  assert.ok(bag.sealed)
  tick(s, o.riderAt + 3 - s.time)
  assert.equal(s.served, 2)
})
