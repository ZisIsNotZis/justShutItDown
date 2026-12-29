import { feedBlock } from '../../src/lid-feed.js'
import { warmHistory, openDozen } from '../../tools/sim/simulate-warm.mjs'
import { prepDemand } from '../../src/prep-screen.js'
import { room, command } from '../../src/coop.js'
import { visitorAt } from '../../src/visitors.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import {
  heating,
  hotEnough,
  errorFor,
  warmSeconds,
  warmHint,
  infusionLeft,
} from '../../src/drinks.js'
import { cupCheck } from '../../src/cup-check.js'
import { basketVisible } from '../../src/citrus-stock.js'

function ordered() {
  const s = fresh()
  s.book.locals = 2
  s.tea = 2000
  s.teaDate = 360
  assert.ok(s.book.off.warmLemon)
  assert.ok(!basketVisible(s))
  act(s, '上架warmLemon', 0)
  assert.ok(basketVisible(s))
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  assert.equal(s.hands[0].label.drink, 'warmLemon')
  assert.equal(s.hands[0].label.ice, false)
  assert.equal(guide(s)[0], '柠檬片')
  return s
}
function pour(s) {
  act(s, 1, 0)
  act(s, '茶阀', 0)
  tick(s, 4.5)
  act(s, '茶阀', 0)
  assert.equal(s.slots[1].tea, 360)
}
function brewed() {
  const s = ordered()
  assert.match(act(s, '柠檬片', 0), /热浸/)
  assert.equal(guide(s)[0], 1)
  pour(s)
  return s
}
test('七片热浸只算敞口热垫，提早封盖不出香，读档换侧垫接着浸', () => {
  let s = brewed()
  tick(s, 3.2)
  assert.equal(infusionLeft(s.slots[1]), 4)
  tick(s, 1.5)
  const c = s.slots[1]
  const date = c.until
  assert.match(cupCheck(s, c), /热浸 1\/4/)
  assert.match(feedBlock(s, c), /还差 3 秒热浸/)
  assert.match(warmHint(c, s.time, true), /热浸中/)
  assert.equal(hotEnough(c, s.time), false)
  assert.equal(warmSeconds(c, s.time), 0)
  act(s, 1, 0)
  act(s, '封杯', 0)
  tick(s, 6)
  assert.match(errorFor(c, c.label, s.time), /浸透/)
  assert.match(act(s, '出餐', 0), /浸透/)
  assert.equal(s.served, 0)
  assert.match(guide(s)[1], /揭盖/)
  act(s, '揭盖', 0)
  s.money = 50
  act(s, '双热垫', 1)
  act(s, 2, 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  const d = s.slots[2]
  assert.ok(Math.abs(d.infused - 1.5) < 1e-6)
  tick(s, 8)
  assert.equal(d.infused, 4)
  assert.equal(d.until, date)
  assert.ok(hotEnough(d, s.time))
  act(s, 2, 1)
  act(s, '封杯', 1)
  act(s, '出餐', 1)
  assert.equal(s.served, 1)
  assert.equal(s.ledger.flows.售茶, 800)
  assert.equal(s.ledger.flows.柠檬片, -120)
})
test('热浸帧长一致，夹自切片带入原期限，盖住或过期均停止加热', () => {
  const a = brewed(),
    b = brewed()
  tick(a, 6)
  for (let i = 0; i < 120; i++) tick(b, 0.05)
  assert.ok(Math.abs(a.slots[1].infused - b.slots[1].infused) < 1e-6)
  const s = ordered()
  const until = s.time + 10
  s.citrus = { ready: [{ day: s.day, n: 7, until }] }
  act(s, '柠檬片', 0)
  assert.equal(s.citrus.ready.length, 0)
  assert.equal(s.ledger.flows.柠檬片, undefined)
  pour(s)
  const c = s.slots[1]
  assert.equal(c.until, until)
  tick(s, 5)
  const n = c.infused
  assert.ok(n > 0)
  tick(s, 2)
  assert.equal(heating(c, s.time), false)
  assert.equal(c.infused, n)
  act(s, 1, 0)
  assert.equal(guide(s)[0], '倒掉')
})
test('漏放柠檬或误加冰不会启动热浸，旧存档维持下架', () => {
  const old = fresh()
  delete old.book.off.warmLemon
  assert.equal(restore(old).book.off.warmLemon, true)
  for (const ice of [false, true]) {
    const s = ordered()
    if (ice) {
      act(s, '柠檬片', 0)
      act(s, '加冰', 0)
      assert.equal(guide(s)[0], '倒掉')
    }
    pour(s)
    tick(s, 9)
    assert.equal(s.slots[1].coolAt, undefined)
    assert.match(warmHint(s.slots[1], s.time, true), ice ? /加冰/ : /七片/)
  }
})

test('搭档黄灯取杯后断线，热浸停在同一刻，归垫续浸后只收一次钱', () => {
  let s = room(brewed())
  tick(s, 5)
  const n = s.slots[1].infused
  command(s, 1, { id: 1, h: 1 })
  command(s, 0, { id: 1, h: 0 })
  assert.equal(s.hands[0], null)
  tick(s, 3)
  s = room(JSON.parse(JSON.stringify(s)))
  assert.equal(s.partner.hands[1].infused, n)
  command(s, 1, { id: 1, h: 1 })
  tick(s, 5)
  command(s, 0, { id: 1, h: 0 })
  s.positions[0].x = 1.75
  command(s, 0, { id: '封杯', h: 0 })
  command(s, 0, { id: '出餐', h: 0 })
  assert.equal(s.served, 1)
  assert.equal(s.ledger.flows.售茶, 800)
})

test('员工守右热垫，热浸到点前不抢，恢复后等绿灯再接手', () => {
  let s = brewed()
  s.money = 100
  for (const id of ['双热垫', '请店员', '阀旁接杯', 1, 2]) act(s, id, 0)
  tick(s, 6)
  assert.ok(s.slots[2].infused > 0)
  s = restore(structuredClone(s))
  tick(s, 1.9)
  assert.equal(s.slots[2].infused, 4)
  tick(s, 10)
  assert.equal(s.staff.served, 1)
  assert.equal(s.ledger.flows.售茶, 800)
})
test('冷热柠檬和原有暖茶同时上架，旧路线和带种子客流均能点到', () => {
  const s = fresh()
  const choices = ['warm', 'hotPearl', 'warmLemon', 'lemon', 'melonLemon']
  for (const k of choices) act(s, '上架' + k, 0)
  for (const seed of [undefined, 152]) {
    s.book.seed = seed
    const seen = new Set()
    for (let n = 0; n < 512; n++) {
      const v = visitorAt(s, n)
      seen.add(v.drink)
      if (v.drink === 'warmLemon') {
        assert.equal(v.ice, false)
        assert.equal(v.sugar, 0)
        assert.ok(!v.rider)
      }
    }
    for (const k of choices) assert.ok(seen.has(k), k)
  }
})

test('会计四日复购，冷热混单后按签预报十二杯，开早整筐冲洗和泡茶并行', () => {
  const s = warmHistory('warmLemon', false)
  assert.equal(s.day, 5)
  assert.equal(s.history[0].flows.售茶, 2400)
  assert.equal(s.history[0].flows.柠檬片, -240)
  assert.equal(s.book.people.楼上会计.streak, 4)
  const plan = prepDemand(s)
  assert.deepEqual(plan, {
    cups: 12,
    tea: 3200,
    milk: 1040,
    pearls: 4,
    fruit: 0,
    sugar: 8,
    ice: 8,
    lemon: 4,
  })
  const pack = openDozen(structuredClone(s))
  const cut = openDozen(s, false, true)
  assert.equal(cut.time, pack.time)
  assert.equal(cut.tea, pack.tea)
  assert.equal(cut.citrusStock.count, plan.lemon)
  assert.equal(cut.citrusStock.place, 'rack')
  assert.equal(Math.round((pack.money - cut.money) * 100), 200)
  assert.deepEqual(prepDemand(cut), plan)
})
