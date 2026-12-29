import { resetStations } from '../../src/simulate-prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, operate, tick, restore } from '../../src/shop.js'
import { runMorning, earnParty, readyBag } from '../../tools/sim/simulate-party.mjs'
import { makeLatte } from '../../tools/sim/simulate-regular.mjs'
import { reservations } from '../../src/orders.js'
import { prepDemand } from '../../src/prep-screen.js'
import { partyLines } from '../../src/drinks.js'
const open = (s) => {
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 4)
  return s.book.queue[0]
}
test('第六天晨跑四袋，十二杯奶只压十二泵，另四杯纯茶', () => {
  let s = runMorning()
  const use = (id) => act(s, id, 0)
  assert.deepEqual(prepDemand(s), {
    cups: 16,
    milk: 1560,
    tea: 4160,
    fruit: 0,
    pearls: 0,
    sugar: 12,
    ice: 4,
  })
  const o = open(s)
  assert.equal(o.event, '晨跑集合')
  assert.equal(o.qty, 16)
  assert.match(partyLines(o)[0], /不另加糖去冰/)
  const initial = s.syrup.left
  const full = s.syrup.full
  for (let n = 0; n < 16; n++) {
    if (n % 4 === 0) act(s, '打包袋', 1)
    if (n < 12) {
      if (!s.kitchen.milk) use('鲜奶')
      makeLatte(s, true)
    } else {
      if (n === 13) {
        use('茶包')
        use('泡茶')
        tick(s, 8)
        use('泡茶')
      }
      for (const id of ['取杯', '标签机', 1, '茶阀']) use(id)
      tick(s, n === 12 ? 4.5 : 4.75)
      for (const id of ['茶阀', 1, '封杯']) use(id)
    }
    act(s, '袋内取放', 1)
    assert.equal(s.hands[0], null)
    if (n % 4 === 3) {
      const bay = n % 8 === 3 ? '甲位' : '乙位'
      if (s.bays[bay]) tick(s, o.pickupAt + 3.01 - s.time)
      assert.match(act(s, bay, 1), /放稳/)
      if (n === 3) {
        assert.equal(s.syrup.left, initial)
        for (const id of ['取茶渣', '倒掉', '清洗站']) use(id)
        s = restore(structuredClone(s))
      }
    }
  }
  tick(s, 10)
  assert.equal(s.ledger.flows.糖浆, -120)
  assert.equal(s.syrup.left + 20 * s.syrup.full, initial + 20 * full - 12)
  assert.equal(s.served, 16)
  assert.equal(s.ledger.flows.售茶, 12400)
  assert.equal(s.ledger.groups[o.id].bags, 4)
  assert.match(s.book.reviews[0].reason, /闹钟/)
  assert.equal(reservations(s).length, 0)
})
test('不另加糖杯的抄签和读签，手动多压退杯', () => {
  const s = runMorning(),
    use = (id) => act(s, id, 0)
  use('读签头')
  const o = open(s)
  use('取杯')
  use('标签机')
  const left = s.syrup.left
  assert.match(operate(s, '读签头', 0), /不加糖/)
  assert.equal(s.syrup.left, left)
  assert.match(use('前台夹'), /不另加糖/)
  for (const id of [1, '茶阀']) use(id)
  tick(s, 2.75)
  for (const id of ['茶阀', 1, '鲜奶', '糖泵', '封杯']) use(id)
  for (let i = 0; i < 4; i++) {
    tick(s, 0.24)
    use('摇匀')
  }
  tick(s, o.pickupAt - s.time)
  assert.match(use('出餐'), /糖量不对/)
  assert.match(s.book.reviews[0].reason, /不另加糖/)
  assert.ok(o.rejected)
  assert.equal(o.left, 16)
})
test('晨跑当天缺纯茶则不能接，次日不补发', () => {
  const s = runMorning()
  act(s, '下架jasmine', 0)
  assert.equal(prepDemand(s).cups, 0)
  assert.equal(open(s), undefined)
  act(s, '上架jasmine', 0)
  resetStations(s)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  act(s, '次日', 0)
  assert.equal(reservations(s).length, 0)
  assert.equal(open(s), undefined)
})
test('十二杯全交但等太久，跑团不约明早', () => {
  const s = earnParty(1)
  act(s, '整包杯', 0)
  act(s, '取杯', 0)
  act(s, '上架jasmine', 0)
  const o = open(s)
  tick(s, o.due - s.time - 25)
  for (let i = 0; i < 3; i++) {
    readyBag(s, 0)
    act(s, '甲位', 0)
    tick(s, 4)
  }
  assert.equal(s.served, 12)
  assert.equal(reservations(s).length, 0)
  assert.equal(s.book.people.跑团老秦.streak, 0)
})
