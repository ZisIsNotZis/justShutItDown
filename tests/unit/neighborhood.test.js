import test from 'node:test'
import assert from 'node:assert/strict'
import { act, restore, tick } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { afterFinale, localShift, visit } from '../../tools/sim/simulate-neighborhood.mjs'
import { serve, open } from '../../tools/sim/simulate-office.mjs'
import { streetResult } from '../../src/neighborhood.js'
import { rent, post } from '../../src/day.js'
import { liveAccount } from '../../src/live-account.js'
import { betweenOrders } from '../../src/between-orders.js'
import { wager } from '../../src/report.js'
const copy = (s) => restore(JSON.parse(JSON.stringify(s)))
test('七天四场后接街坊，骑手核袋逐杯入账，授匾跨月留底不重复发奖', () => {
  let s = visit()
  const plaque = s.calls.plaque
  assert.deepEqual([plaque.first.left, plaque.last.left], [1036, 1341])
  assert.deepEqual(s.history[0].street.byDrink, {
    jasmine: 3,
    foam: 1,
    latte: 1,
  })
  assert.equal(s.history[0].flows.打包袋, -25)
  assert.equal(s.history[0].won, false)
  assert.equal(s.history[0].flows.赌约奖金, undefined)
  assert.equal(s.wins, 4)
  delete s.calls
  s = copy(s)
  assert.deepEqual(s.calls.plaque, plaque)
  for (let i = 0; i < 31; i++) {
    act(s, '次日', 0)
    assert.equal(s.ledger.street, undefined)
    act(s, '打烊', 0)
  }
  assert.ok(s.history.every((d) => !d.plaque))
  assert.deepEqual(copy(s).calls.plaque, plaque)
  assert.match(wager(s), /街坊作证/)
})
test('小叶团单的预收、逐杯流水不充街坊现金，老档不倒推', () => {
  const s = afterFinale()
  act(s, '小叶接5', 0)
  open(s)
  act(s, '收备料款' + s.book.queue[0].id, 0)
  assert.equal(s.ledger.advance.received, 1000)
  for (let n = 0; n < 5; n++) serve(s)
  assert.equal(s.ledger.flows.售茶, 3500)
  const v = streetResult(s, rent)
  assert.equal(v.sales, 0)
  assert.equal(v.cups, 0)
  assert.equal(v.left, -800)
  delete s.ledger.street
  const legacy = copy(s)
  act(legacy, '打烊', 0)
  assert.equal(legacy.history[0].visit, undefined)
  act(legacy, '次日', 0)
  assert.ok(legacy.ledger.street)
})
test('买备料屏后经营净现金仍正，含设备的街坊结余转负', () => {
  const s = localShift(afterFinale())
  const before = streetResult(s, rent)
  assert.equal(before.left, 1036)
  act(s, '装备料屏', 0)
  assert.equal(streetResult(s, rent).left, -564)
  assert.match(act(s, '打烊', 0), /设备今天花了 16/)
  assert.equal(s.history[0].net, 1036)
  assert.equal(s.history[0].visit.passed, false)
})
test('搭档丢废杯后脏手碰杯口，洗手、清场、读档也保留事件，连续天数中断', () => {
  const first = localShift(afterFinale())
  act(first, '打烊', 0)
  act(first, '次日', 0)
  const s = room(localShift(first))
  s.positions[1].x = -1.7
  const use = (id, h = 0) => command(s, 1, { id, h })
  use('取杯')
  use(4)
  use('取杯')
  use('倒掉')
  assert.match(use(4), /脏手碰了杯口/)
  use('倒掉')
  use('清洗站')
  tick(s, 2)
  const next = copy(s)
  assert.match(act(next, '打烊', 0), /手刚弄脏/)
  assert.equal(next.history[0].visit.streak, 0)
  assert.equal(next.calls.plaque, undefined)
  act(next, '次日', 0)
  assert.doesNotMatch(wager(next), /已过一天/)
})
test('混合整袋中错一杯时不记收入，按原单中的基础饮品归类', () => {
  for (const good of [false, true]) {
    const s = afterFinale()
    act(s, '小叶接0', 0)
    s.book.locals = 8
    act(s, '接单开关', 0)
    tick(s, s.book.next + 1)
    act(s, '接单开关', 0)
    assert.equal(s.book.queue[0].items.length, 4)
    act(s, '打包袋', 1)
    for (let n = 0; n < 4; n++) {
      act(s, '取杯', 0)
      act(s, '标签机', 0)
      const c = s.hands[0]
      Object.assign(c, {
        pearls: n === 3 && good ? 1 : 0,
        tea: [380, 300, 220, 220][n],
        ice: c.label.ice,
        lid: true,
        shakes: 4,
        fruit: n === 1,
        hits: 4,
        milk: n >= 2 ? 130 : 0,
        sugar: c.label.sugar,
      })
      act(s, '袋内取放', 1)
    }
    act(s, '出餐', 1)
    if (good) {
      assert.equal(s.ledger.street.sales, 3000)
      assert.equal(streetResult(s, rent).kinds, 4)
      continue
    }
    assert.equal(s.ledger.errors, 1)
    assert.equal(s.ledger.street.sales, 0)
    assert.match(streetResult(s, rent).reason, /退杯/)
  }
})

test('街坊作证日收到果蝇差评，清掉厨余仍有账可查，梁叔不给匾', () => {
  const s = localShift(afterFinale())
  assert.equal(streetResult(s, rent).passed, true)
  s.ledger.reputation.卫生 = 1
  assert.match(streetResult(s, rent).reason, /果蝇/)
  assert.match(act(s, '打烊', 0), /瓜皮/)
  assert.equal(s.history[0].visit.streak, 0)
})

test('回收纸板能补店里的现金，不能把街坊零结余变成第二天胜局', () => {
  const first = localShift(afterFinale())
  act(first, '打烊', 0)
  act(first, '次日', 0)
  const s = localShift(first)
  post(s, '设备', -1341)
  s.supply.flats = 1
  act(s, '旧纸板', 1)
  act(s, '收货', 1)
  act(s, '清洗站', 1)
  assert.equal(s.ledger.flows.纸板回收, 20)
  const next = copy(s)
  const a = liveAccount(next)
  assert.equal(a.visit.prior, true)
  assert.equal(a.visit.left, 0)
  assert.equal(a.net, 1361)
  assert.equal(a.visit.failed, '')
  assert.match(wager(next), /扣完支出没剩钱/)
  assert.match(betweenOrders(next, false)[1], /扣完支出没剩钱/)
  act(next, '打烊', 0)
  assert.equal(next.phase, 'closed')
  assert.equal(next.calls.plaque, undefined)
  assert.equal(next.history[0].visit.left, 0)
  assert.equal(next.history[0].net, a.net)
  act(next, '次日', 0)
  assert.equal(liveAccount(next).visit.prior, false)
})

test('回访的试算和提示遇到卫生违规直接说明重来，隔天回执不延续', () => {
  const s = localShift(afterFinale())
  s.history[0].visit = { passed: true, day: s.day - 2 }
  assert.doesNotMatch(wager(s), /已过一天/)
  assert.equal(liveAccount(s).visit.prior, false)
  s.ledger.street.touches++
  assert.match(betweenOrders(s, false)[1], /脏手碰过杯口.*明天重新算/)
  assert.match(wager(s), /脏手碰过杯口.*明天重来/)
})
