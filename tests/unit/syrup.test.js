import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore, act, tick } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { doses, rackSize } from '../../src/syrup.js'

test('糖浆按实际出料结算，满杯不扣，整瓶和空瓶都要归架，次日只换空瓶', () => {
  const s = fresh()
  delete s.syrup
  restore(s)
  act(s, '取杯', 0)
  s.hands[0].tea = 499
  act(s, '糖泵', 0)
  assert.equal(s.syrup.left, doses)
  s.hands[0].tea = 0
  for (let i = 0; i <= doses; i++) act(s, '糖泵', 0)
  assert.equal(s.ledger.flows.糖浆, -10 * doses)
  assert.equal(s.hands[0].sugar, doses)
  s.clean.hands[1] = true
  assert.match(act(s, '糖瓶架', 1), /洗手/)
  act(s, '清洗站', 1)
  act(s, '糖瓶架', 1)
  assert.match(act(s, '打烊', 0), /糖瓶/)
  act(s, '糖泵', 1)
  act(s, '糖泵', 0)
  assert.match(act(s, '打烊', 0), /糖瓶/)
  act(s, '糖瓶架', 1)
  assert.equal(s.syrup.empty, 1)
  assert.match(act(s, '打烊', 0), /拆洗糖嘴/)
  act(s, '糖泵', 1)
  act(s, '洗糖嘴', 1)
  tick(s, 2)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.deepEqual(s.syrup, {
    full: rackSize,
    empty: 0,
    left: doses - 1,
    opened: 1,
  })
})
test('两个搭档同时换瓶只能装上一瓶，读档后退回另一瓶', () => {
  let s = room()
  s.syrup.left = 0
  const use = (seat, id) => command(s, seat, { id, h: 0 })
  for (const seat of [0, 1]) use(seat, '糖瓶架')
  use(1, '糖泵')
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.match(use(0, '糖泵'), /用完再换/)
  for (const seat of [0, 1]) use(seat, '糖瓶架')
  assert.deepEqual(s.syrup, { full: rackSize - 1, empty: 1, left: doses })
})
test('加急按架上空瓶锁定，跨席重复叫货只付一次运费，最后一瓶不重复领取', () => {
  let s = room()
  s.syrup = { left: 0, empty: 2, full: 3 }
  const use = (seat, id) => command(s, seat, { id, h: 0 })
  s.money = 0.99
  assert.match(use(0, '加急换糖'), /运费还差/)
  s.money = 1
  for (const seat of [0, 1]) {
    use(seat, '加急换糖')
    use(seat, '白糖瓶')
    use(seat, '糖浆交接')
  }
  assert.equal(s.money, 0)
  assert.equal(s.syrup.empty, 0)
  assert.equal(s.syrup.delivery.left, 2)
  tick(s, 15)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 15)
  use(0, '糖浆交接')
  use(0, '糖浆交接')
  assert.equal(s.syrup.delivery.left, 1)
  use(0, '糖泵')
  use(1, '糖浆交接')
  use(0, '糖浆交接')
  assert.equal(s.hands[0].count, 0)
  assert.equal(s.partner.hands[0].count, doses)
  assert.equal(s.syrup.delivery, undefined)
  for (const seat of [0, 1]) use(seat, '糖瓶架')
  assert.deepEqual(s.syrup, { left: 20, full: 4, empty: 1 })
  assert.deepEqual(s.ledger.flows, { 糖浆加急运费: -100 })
})
test('加急中途或到货后打烊，次晨不重复补货，已付运费计入当日', () => {
  for (const wait of [12, 45]) {
    const s = fresh()
    s.syrup = { left: 3, empty: 5, full: 0 }
    act(s, '加急换糖', 0)
    tick(s, wait)
    act(s, '打烊', 0)
    act(s, '次日', 0)
    assert.deepEqual(s.syrup, { left: 3, empty: 0, full: 5 })
    assert.equal(s.history[0].flows.糖浆加急运费, -100)
  }
})
test('百杯全糖分量，第四只空瓶归架时叫货，一趟加急够用到最后一泵', () => {
  const s = fresh()
  const hand = (id) => act(s, id, 1)
  for (let i = 0; i < 100; i++) {
    if (!s.syrup.left) {
      hand('糖瓶架')
      hand('糖泵')
      hand('糖瓶架')
    }
    if (i === 40) hand('加急换糖')
    if (i === 50) {
      for (let j = 0; j < 4; j++) {
        hand('白糖瓶')
        hand('糖浆交接')
        hand('糖瓶架')
      }
    }
    // Isolate sugar consumption from the independent cup and delivery costs.
    s.hands[0] = { tea: 220, milk: 130 }
    act(s, '糖泵', 0)
    act(s, '糖泵', 0)
    assert.equal(s.hands[0].sugar, 2)
    tick(s, 3)
  }
  assert.deepEqual(s.syrup, { left: 0, full: 0, empty: 5 })
  assert.deepEqual(s.ledger.flows, { 糖浆: -2000, 糖浆加急运费: -100 })
  assert.equal(s.money, 9)
})
