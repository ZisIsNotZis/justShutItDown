import { clearOldMelons } from '../../src/simulate-prep.js'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { earnBooking, latteMorning, makeLatte } from './simulate-regular.mjs'
import { resetStations } from '../../src/simulate-prep.js'
import { recipe, partyLines } from '../../src/drinks.js'
import { reservations } from '../../src/orders.js'

export function earnParty(seed) {
  const s = earnBooking(seed)
  latteMorning(s)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  act(s, '打包袋', 1)
  act(s, '甲位', 1)
  for (let i = 0; i < 4; i++) {
    makeLatte(s)
    act(s, '甲位', 0)
  }
  tick(s, 63)
  assert.equal(s.served, 4)
  assert.equal(reservations(s)[0].flavours.length, 3)
  resetStations(s)
  const msg = act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', msg)
  act(s, '次日', 0)
  clearOldMelons(s)
  return s
}
// Isolate bag scheduling from the recipe work. Use real printer and bag actions.
export function readyBag(s, h) {
  act(s, '打包袋', h)
  for (let i = 0; i < 4; i++) {
    act(s, '取杯', 1 - h)
    act(s, '标签机', 1 - h)
    const cup = s.hands[1 - h]
    const r = recipe(cup.label)
    Object.assign(cup, {
      tea: r.tea,
      milk: r.milk,
      fruit: r.fruit,
      hits: 4,
      shakes: 4,
      sugar: cup.label.sugar,
      ice: cup.label.ice,
      lid: true,
      until: s.time + 230,
    })
    act(s, '袋内取放', h)
    assert.equal(s.hands[1 - h], null)
  }
}

export function rush() {
  const s = earnParty()
  const p = s.book.people.跑团老秦
  for (const guest of ['一中小周', '小区保安', '楼上会计'])
    s.book.people[guest] = structuredClone(p)
  s.book.visits = 3
  s.book.contracts = 2
  act(s, '上架melon', 0)
  act(s, '上架jasmine', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 24)
  return s
}

export function earnRun() {
  const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
  let s = reload(earnParty(1))
  const use = (id) => act(s, id, 0)
  use('上架jasmine')
  use('订茶')
  use('订奶')
  use('烧水机')
  tick(s, 24)
  latteMorning(s)
  use('接单开关')
  use('接单开关')
  tick(s, 3)
  const [o] = s.book.queue
  assert.deepEqual(
    partyLines(o).map((line) => line.split('号 ')[1]),
    ['茉莉鲜奶茶 半糖正常冰', '茉莉鲜奶茶 全糖去冰', '茉莉纯茶 去冰'],
  )
  for (let n = 0; n < 12; n++) {
    if (n % 4 === 0) act(s, '打包袋', 1)
    if (n < 8) {
      if (!s.kitchen.milk) use('鲜奶')
      makeLatte(s)
    } else {
      if (n === 11) {
        assert.equal(Math.round(s.tea), 100)
        use('小茶包')
        use('泡茶')
        tick(s, 8)
        use('泡茶')
      }
      for (const id of ['取杯', '标签机', 1, '茶阀']) use(id)
      tick(s, 4.75)
      for (const id of ['茶阀', 1, '封杯']) use(id)
    }
    act(s, '袋内取放', 1)
    assert.equal(s.hands[0], null)
    if (n % 4 === 3) {
      const bay = n === 7 ? '乙位' : '甲位'
      if (s.bays[bay]) tick(s, o.pickupAt + 3.01 - s.time)
      assert.match(act(s, bay, 1), /放稳/)
      if (n === 3)
        for (const id of ['取茶渣', '倒掉', '清洗站', '收茶', '茶包']) use(id)
      if (n === 7) s = reload(s)
    }
  }
  tick(s, 10)
  assert.equal(s.served, 12)
  assert.equal(s.ledger.groups[o.id].bags, 3)
  assert.equal(s.ledger.flows.售茶, 8800)
  assert.equal(Math.round(s.tea), 620)

  return s
}
export function runMorning() {
  const s = earnRun()
  resetStations(s)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  act(s, '次日', 0)
  clearOldMelons(s)
  for (const id of ['订奶', '烧水机']) act(s, id, 0)
  tick(s, 24)
  latteMorning(s)
  return s
}
