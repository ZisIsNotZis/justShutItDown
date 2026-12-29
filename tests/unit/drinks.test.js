import { finishPearls } from '../../src/simulate-prep.js'
import { heatWater, resetStations } from '../../src/simulate-prep.js'
import { prepareFive } from '../../src/simulate-prep.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { menu, volume, recipe, errorFor } from '../../src/drinks.js'
import { describe } from '../../src/labels.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function boil(s) {
  heatWater(s, 2)
  act(s, '珍珠锅', 0)
  for (let i = 0; i < 3; i++) {
    tick(s, 0.25)
    act(s, '珍珠锅', 0)
  }
  tick(s, 17.25)
  finishPearls(s)
}
test('真实队列与标签包含四种产品，价格、糖量与茶量独立于冰量', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  s.book.locals = 2
  tick(s, 79)
  assert.deepEqual(
    s.book.queue.map((o) => o.drink),
    ['jasmine', 'latte', 'boba', 'melon'],
  )
  assert.deepEqual(
    s.printer.roll.map((l) => l.sugar),
    [0, 0, 1, 2],
  )
  assert.match(describe(s.printer.roll.at(-1)), /珍珠鲜奶茶 全糖去冰/)
  assert.equal(recipe({}).price, 700)
})
test('漏搅结团须清锅，无成品收入，等待和清锅不会复制珍珠', () => {
  const s = fresh()
  heatWater(s, 2)
  act(s, '珍珠锅', 0)
  tick(s, 18)
  assert.equal(s.kitchen.pot.stage, 'clumped')
  act(s, '取杯', 1)
  act(s, '珍珠锅', 1)
  assert.equal(s.hands[1].pearls, undefined)
  act(s, '珍珠锅', 0)
  assert.equal(s.ledger.wastePearls, 6)
  assert.deepEqual(s.ledger.pearlLoss, { clumped: 6 })
  boil(s)
  assert.equal(s.kitchen.pot.stage, 'ready')
  tick(s, 241)
  assert.equal(s.kitchen.pot.stage, 'expired')
  act(s, '珍珠锅', 1)
  assert.equal(s.hands[1].pearls, undefined)
})
test('满杯不扣库存，混合后按最早原料时限，错糖与未摇匀有不同反馈', () => {
  const s = fresh()
  boil(s)
  act(s, '鲜奶', 0)
  act(s, '取杯', 1)
  const c = s.hands[1]
  c.tea = 380
  act(s, '鲜奶', 1)
  assert.equal(s.kitchen.milk, 780)
  c.tea = 220
  act(s, '鲜奶', 1)
  act(s, '珍珠锅', 1)
  assert.equal(c.until, s.kitchen.pot.end + 246)
  assert.equal(s.kitchen.milk, 650)
  const o = { drink: 'boba', sugar: 1, ice: true }
  act(s, '加冰', 1)
  assert.equal(errorFor(c, o), '糖量不对')
  act(s, '糖泵', 1)
  assert.equal(errorFor(c, o), '奶没摇匀')
  act(s, '摇匀', 1)
  assert.ok(!c.shakes)
  act(s, '封杯', 1)
  for (let i = 0; i < 4; i++) {
    tick(s, 0.25)
    act(s, '摇匀', 1)
  }
  assert.equal(errorFor(c, o), '')
  assert.equal(volume(c), 465)
})
test('同一营业日完成混合队列，定量阀按签识别，重载后仍按品种收款', () => {
  let s = fresh()
  s.money = 100
  act(s, '定量阀', 0)
  heatWater(s, 5)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  boil(s)
  act(s, '泡茶', 0)
  act(s, '鲜奶', 0)
  s.book.locals = 2
  act(s, '接单开关', 0)
  tick(s, 79)
  act(s, '接单开关', 0)
  for (const key of ['jasmine', 'latte', 'boba']) {
    act(s, '取杯', 0)
    act(s, '标签机', 0)
    assert.equal(s.hands[0].label.drink, key)
    act(s, 1, 0)
    act(s, '茶阀', 0)
    tick(s, 5)
    assert.equal(s.slots[1].tea, menu[key].tea)
    assert.equal(s.open, false)
    s = reload(s)
    act(s, 1, 1)
    const c = s.hands[1]
    if (c.label.ice) act(s, '加冰', 1)
    if (menu[key].milk) {
      act(s, '鲜奶', 1)
      for (let i = 0; i < c.label.sugar; i++) act(s, '糖泵', 1)
    }
    if (menu[key].pearls) act(s, '珍珠锅', 1)
    act(s, '封杯', 1)
    if (c.milk)
      for (let i = 0; i < 4; i++) {
        tick(s, 0.25)
        act(s, '摇匀', 1)
      }
    act(s, '出餐', 1)
    assert.equal(s.hands[1], null)
  }
  assert.equal(s.served, 3)
  assert.equal(s.ledger.flows.售茶, 2300)
  assert.equal(s.kitchen.pot.left, 5)
  assert.equal(s.kitchen.milk, 520)
  assert.equal(s.tea, 2180)
  assert.equal(s.ledger.flows.糖浆, -30)
})
test('四杯拼单全工序乱序交付，按杯序计价，重载不重复交杯', () => {
  let s = fresh()
  s.book.locals = 8
  heatWater(s, 5)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  boil(s)
  act(s, '泡茶', 0)
  prepareFive(s)
  act(s, '鲜奶', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  const group = s.book.queue.find((o) => o.items)
  assert.equal(group.qty, 4)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  act(s, 2, 0)
  act(s, '标签机', 0)
  assert.deepEqual(
    s.hands[0].strip.map((l) => l.drink),
    ['jasmine', 'melon', 'latte', 'boba'],
  )
  for (let i = 3; i < 7; i++) {
    act(s, '取杯', 1)
    act(s, i, 1)
    act(s, i, 0)
  }
  for (const i of [3, 1, 0, 2]) {
    act(s, i + 3, 0)
    const l = s.hands[0].label,
      r = recipe(l)
    if (r.fruit) {
      act(s, '加瓜', 0)
      for (let j = 0; j < 4; j++) act(s, '暴锤', 0)
    }
    act(s, 1, 0)
    act(s, '茶阀', 0)
    tick(s, r.tea / 80)
    act(s, '茶阀', 0)
    act(s, 1, 0)
    if (r.milk) act(s, '鲜奶', 0)
    for (let n = 0; n < l.sugar; n++) act(s, '糖泵', 0)
    if (r.pearls) act(s, '珍珠锅', 0)
    if (l.ice) act(s, '加冰', 0)
    act(s, '封杯', 0)
    if (r.milk)
      for (let n = 0; n < 4; n++) {
        act(s, '摇匀', 0)
        tick(s, 0.25)
      }
    act(s, '出餐', 0)
    assert.equal(s.hands[0], null)
    if (i === 3) {
      s = reload(s)
      assert.equal(s.book.queue.find((o) => o.items).items[3].done, true)
      const replay = reload(s)
      replay.hands[0] = { label: l, lid: true }
      assert.match(act(replay, '出餐', 0), /已交过/)
    }
  }
  assert.equal(s.ledger.flows.售茶, 3000)
  assert.equal(s.book.queue.length, 1)
})
test('余珍珠须清锅，打烊核销已开鲜奶，次日不遗留旧料', () => {
  const s = fresh()
  boil(s)
  act(s, '鲜奶', 0)
  act(s, '取杯', 0)
  act(s, '鲜奶', 0)
  act(s, '珍珠锅', 0)
  act(s, 2, 0)
  assert.match(act(s, '打烊', 0), /清锅/)
  act(s, '清锅', 1)
  act(s, '烧水机', 1)
  act(s, '打烊', 1)
  assert.equal(s.history[0].wastePearls, 5)
  assert.equal(s.history[0].wasteMilk, 650)
  act(s, '次日', 0)
  assert.equal(s.kitchen.milk, 0)
  assert.ok(s.slots[2].stale)
})
test('双份珍珠按签定量，少舀会被指出，隔天复购仍记得加料', () => {
  let s = fresh()
  s.money = 100
  act(s, '定量阀', 0)
  heatWater(s, 5)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  boil(s)
  act(s, '泡茶', 0)
  act(s, '鲜奶', 0)
  s.book.locals = 6
  act(s, '接单开关', 0)
  tick(s, 34)
  act(s, '接单开关', 0)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  assert.match(describe(s.hands[0].label), /双份珍珠鲜奶茶 半糖正常冰/)
  act(s, 1, 0)
  s = reload(s)
  act(s, '茶阀', 0)
  tick(s, 4)
  assert.equal(s.slots[1].tea, 180)
  act(s, 1, 0)
  for (const id of ['鲜奶', '糖泵', '加冰', '珍珠锅']) act(s, id, 0)
  const short = reload(s)
  act(short, '封杯', 0)
  assert.match(act(short, '出餐', 0), /才一勺/)
  assert.match(short.book.reviews[0].reason, /双份/)
  assert.equal(short.served, 0)
  assert.equal(short.ledger.pearlFlow.sent, undefined)
  act(s, '珍珠锅', 0)
  assert.equal(volume(s.hands[0]), 470)
  assert.equal(s.kitchen.pot.left, 4)
  act(s, '封杯', 0)
  for (let j = 0; j < 4; j++) {
    tick(s, 0.25)
    act(s, '摇匀', 0)
  }
  act(s, '出餐', 0)
  assert.deepEqual(s.ledger.pearlFlow, { loaded: 6, sent: 2 })
  assert.equal(s.ledger.flows.售茶, 1100)
  tick(s, 200)
  act(s, '清锅', 0)
  resetStations(s)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  s = reload(s)
  act(s, '接单开关', 0)
  tick(s, 34)
  const repeat = s.book.queue.find((o) => o.guest === '楼上会计')
  assert.equal(repeat.extraPearls, true)
  assert.match(repeat.note, /上次/)
  assert.equal(recipe(repeat).tea, 180)
})
test('双份珍珠全糖正常冰手工上限刚好满杯，再舀不扣锅里余料', () => {
  const s = fresh()
  boil(s)
  act(s, '取杯', 0)
  Object.assign(s.hands[0], { tea: 200, milk: 130, sugar: 2, ice: true })
  for (let i = 0; i < 2; i++) act(s, '珍珠锅', 0)
  assert.equal(volume(s.hands[0]), 500)
  assert.match(act(s, '珍珠锅', 0), /装不下/)
  assert.equal(s.kitchen.pot.left, 4)
})
