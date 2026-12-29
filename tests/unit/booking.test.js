import test from 'node:test'
import assert from 'node:assert/strict'
import { act, restore, tick, fresh } from '../../src/shop.js'
import { line, request, collectionNotice } from '../../src/guests.js'
import { reservations } from '../../src/orders.js'
import { earnBooking, latteMorning, makeLatte } from '../../tools/sim/simulate-regular.mjs'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function open(s) {
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  return s.book.queue[0]
}
test('三天正常做单挣到四杯预订，开门出签，到店前不能收款，整袋读档自动核单', () => {
  const s = earnBooking()
  assert.deepEqual(
    s.history.map((d) => d.cups),
    [5, 3, 3],
  )
  assert.equal(s.money, 73.18)
  assert.equal(s.day, 4)
  assert.match(s.book.reviews.find((v) => v.id === 7).reason, /四杯/)
  assert.equal(reservations(s).length, 1)
  latteMorning(s)
  const o = open(s)
  assert.equal(o.qty, 4)
  assert.match(o.note, /#7/)
  assert.deepEqual(line(s), [])
  assert.equal(reservations(s).length, 0)
  assert.deepEqual(
    s.printer.roll.map((l) => [l.drink, l.ice, l.sugar]),
    Array(4).fill(['latte', true, 1]),
  )
  act(s, '打包袋', 1)
  act(s, '甲位', 1)
  for (let i = 0; i < 4; i++) {
    makeLatte(s)
    assert.match(act(s, '出餐', 0), /还没到/)
    act(s, '甲位', 0)
  }
  assert.equal(s.served, 0)
  const t = reload(s)
  tick(t, o.pickupAt - t.time - 2)
  assert.equal(collectionNotice(t, t.book.queue[0]), '跑团老秦 · 甲位待取')
  const moved = reload(t)
  act(moved, '甲位', 1)
  assert.equal(
    collectionNotice(moved, moved.book.queue[0]),
    '跑团老秦 · 来取 #' + o.id,
  )
  act(moved, '乙位', 1)
  assert.equal(
    collectionNotice(moved, moved.book.queue[0]),
    '跑团老秦 · 乙位待取',
  )
  tick(t, o.pickupAt - t.time)
  assert.match(request(t, line(t)[0]), /甲位核单中/)
  tick(t, 2.99)
  assert.equal(t.served, 0)
  tick(t, 0.02)
  tick(s, o.pickupAt + 3.01 - s.time)
  for (const shop of [s, t]) {
    assert.equal(collectionNotice(reload(shop)), '跑团老秦 · 甲位已取 4杯')
    assert.equal(shop.served, 4)
    assert.equal(shop.ledger.flows.售茶, 3600)
    assert.equal(shop.bays.甲位, null)
    assert.equal(shop.book.reviews[0].wait, 3)
    assert.equal(shop.book.people.跑团老秦.visits, 4)
    assert.deepEqual(line(shop), [])
  }
})
test('下架暂缓预订，营业中重新上架不插队，次日恢复并按到店后等待计超时', () => {
  const s = earnBooking()
  act(s, '下架latte', 0)
  open(s)
  assert.equal(s.book.queue.length, 0)
  assert.equal(reservations(s)[0].off, true)
  act(s, '上架latte', 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  const o = open(s)
  tick(s, o.due - s.time)
  assert.equal(s.ledger.missed, 4)
  assert.equal(s.book.reviews[0].wait, 125)
  assert.equal(s.book.people.跑团老秦.streak, 0)
  assert.equal(s.printer.roll.length, 0)
  assert.equal(reservations(s).length, 0)
})
test('多位老客预订按实际到店排队，开门和复接不重复，保留双份珍珠', () => {
  const s = fresh()
  const names = ['小区保安', '一中小周', '楼上会计', '跑团老秦']
  s.book.people = Object.fromEntries(
    names.map((name, i) => [
      name,
      {
        drink: 'boba',
        ice: false,
        sugar: 2,
        extraPearls: true,
        reservedFrom: 10 + i,
        back: 1,
        streak: 3,
        visits: 3,
      },
    ]),
  )
  open(s)
  assert.equal(s.book.queue.length, 5)
  assert.equal(s.printer.roll.filter((l) => l.extraPearls).length, 16)
  assert.equal(line(s).length, 1)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 150)
  assert.deepEqual(
    line(s).map((o) => o.guest),
    ['行政小叶', ...names],
  )
  assert.equal(s.book.serial, 5)
})
test('跑友分糖冰复购，四杯先取一袋，两种奶茶继续带进十二杯接龙', () => {
  const s = earnBooking(1)
  const [plan] = reservations(s)
  assert.equal(plan.copies, 2)
  assert.equal(plan.p.sugar, 1)
  assert.equal(plan.p.ice, true)
  const flavours = [
    { drink: 'latte', sugar: 1, ice: true },
    { drink: 'latte', sugar: 2, ice: false },
  ]
  assert.deepEqual(plan.flavours, flavours)
  latteMorning(s)
  const o = open(s)
  assert.deepEqual(
    o.items,
    flavours.flatMap((f) => [f, f]),
  )
  assert.equal(o.due - o.pickupAt, 125)
  act(s, '打包袋', 1)
  act(s, '甲位', 1)
  for (let i = 0; i < 4; i++) {
    makeLatte(s)
    act(s, '甲位', 0)
  }
  const t = reload(s)
  tick(t, o.pickupAt + 3.1 - t.time)
  assert.equal(t.served, 4)
  assert.equal(t.ledger.flows.售茶, 3600)
  const [next] = reservations(t)
  assert.equal(next.copies, 4)
  assert.deepEqual(next.flavours, [
    ...flavours,
    { drink: 'jasmine', ice: false, sugar: 0 },
  ])
})
test('跑友的糖冰做反会退杯，不收钱也不减余单', () => {
  let s
  earnBooking(1, (state, o) => {
    if (o.qty === 2) s = structuredClone(state)
  })
  makeLatte(s)
  const first = s.hands[0]
  act(s, 3, 0)
  makeLatte(s)
  const second = s.hands[0]
  ;[first.label, second.label] = [second.label, first.label]
  assert.equal(s.book.queue[0].rejected, false)
  assert.match(act(s, '出餐', 0), /退杯.*糖量/)
  assert.equal(s.served, 0)
  assert.equal(s.book.queue[0].left, 2)
  assert.equal(s.ledger.flows.售茶 ?? 0, 0)
  assert.equal(reservations(s).length, 0)
  assert.equal(s.book.queue[0].rejected, true)
})
