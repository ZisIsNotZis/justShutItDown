import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, fresh, restore } from '../../src/shop.js'
import { melonPurchase } from '../../src/staff-fruit.js'
import { guide } from '../../src/guide.js'
import { aisleWalk } from '../../tools/sim/simulate-aisle.mjs'
import { rush } from '../../tools/sim/simulate-guided-rush.mjs'
import { enqueue } from '../../src/labels.js'

function setup(qty = 30) {
  const s = fresh()
  s.money = 100
  act(s, '请备料员', 0)
  act(s, '店员订瓜', 0)
  const o = { id: 1, qty, left: qty, drink: 'melon', due: 999 }
  s.book.queue = [o]
  enqueue(s, o)
  s.supply.stock = s.supply.consigned = 0
  s.supply.stockLots = []
  return s
}
test('小禾代订只补已接单的净缺口，水池、切板、筐和黄篮抵扣，搬运中不买', () => {
  const s = setup()
  assert.equal(melonPurchase(s), '订三箱')
  s.supply.stock = 1
  s.prep.sink = { remaining: 1 }
  assert.equal(melonPurchase(s), '订瓜')
  s.prep.board = { cuts: 4 }
  s.supply.mini = { eta: 10 }
  s.fruitDates = Array(10).fill(180)
  s.prep.catchDates = Array(5).fill(180)
  assert.equal(melonPurchase(s), undefined)
  s.fruitDates = []
  s.hands[1] = { tool: '整瓜' }
  assert.equal(melonPurchase(s), undefined)
})
test('走到牌前重算缺口和留款，撤派、抢订、撤单都不重复扣款', () => {
  for (const mode of [
    '撤收',
    '撤切',
    '撤订',
    '抢先',
    '留款',
    '撤单',
    '钱少',
    '正常',
  ]) {
    let s = setup()
    tick(s, 0.2)
    assert.equal(s.prepper.task, '代订西瓜')
    if (mode === '撤收') act(s, '店员备瓜', 1)
    if (mode === '撤切') act(s, '店员备瓜', 0)
    if (mode === '撤订') act(s, '店员订瓜', 0)
    if (mode === '抢先') act(s, '订瓜', 0)
    if (mode === '撤单') s.book.queue = []
    if (mode === '钱少') s.money = 8
    if (mode === '留款') {
      s.money = 8
      act(s, '代订留款', 0)
    }
    tick(s, 6)
    s = restore(structuredClone(s))
    tick(s, 3)
    const spend = mode === '正常' ? 2400 : mode === '钱少' ? 800 : 0
    assert.equal(s.ledger.caseOrders?.melons || 0, spend, mode)
    assert.equal(
      -(s.ledger.flows.订瓜 || 0) || 0,
      mode === '抢先' ? 800 : spend,
      mode,
    )
  }
})
test('百杯同时补杯、管茶、清皮、订瓜，半程读档，三档操作节奏与店主下单对照', () => {
  for (const pace of [0.18, 0.3, 0.5]) {
    for (const moving of [false, true])
      for (const delegate of [false, true]) {
        const walk = moving ? aisleWalk() : undefined
        let manual = 0,
          last
        const r = rush(
          100,
          'auto',
          pace,
          false,
          3,
          true,
          { recycle: true },
          false,
          { upper: true, supply: true, cups: 'twin' },
          {
            duties: delegate ? [['店员订瓜']] : [],
            walk,
            afterAction(s, id) {
              last = s
              if (id === '订瓜' || id === '订三箱') manual++
            },
          },
        )
        console.log({
          pace,
          delegate,
          manual,
          metres: walk?.metres(),
          time: r.t,
          actions: r.actions,
          walked: +r.walked.toFixed(1),
        })
        assert.equal(r.served, 100)
        assert.ok(r.saved)
        assert.equal(r.loaded, 20)
        assert.equal(r.errors + r.spilled + r.missed, 0)
        assert.equal(r.spent, -8000)
        assert.equal(last.ledger.caseOrders.melons ?? 0, delegate ? 8000 : 0)
        assert.equal(manual === 0, delegate)
      }
  }
})

test('四杯混单只要两份瓜，小禾到黄篮取小瓜，读档后收洗切完且只扣一次', () => {
  let s = setup(4)
  s.book.queue[0].items = ['melon', 'jasmine', 'pink', 'latte'].map(
    (drink) => ({ drink }),
  )
  s.money = 2.5
  assert.equal(melonPurchase(s), '订小瓜')
  tick(s, 4)
  assert.equal(s.money, 0)
  assert.ok(s.supply.mini.eta > 0)
  s = restore(structuredClone(s))
  const tasks = new Set()
  for (let i = 0; i < 300; i++) {
    tick(s, 0.1)
    tasks.add(s.prepper.target)
  }
  for (const id of ['取小瓜', '洗瓜', '切瓜']) assert.ok(tasks.has(id), id)
  assert.equal(s.melon, 2)
  assert.equal(s.supply.mini, undefined)
  assert.equal(s.ledger.caseOrders.mini, 250)
  assert.equal(s.ledger.flows.订小瓜, -250)
  assert.equal(s.ledger.flows.订瓜, undefined)
})
test('小瓜代订在牌前重算数量、授权和现金，寄售瓜还没付的五元不得花掉', () => {
  for (const mode of [
    '撤单',
    '手订',
    '撤派',
    '缺款',
    '留款',
    '改大单',
    '寄售',
  ]) {
    const s = setup(2)
    tick(s, 0.2)
    assert.equal(s.prepper.target, '订小瓜')
    if (mode === '撤单') s.book.queue = []
    if (mode === '手订') act(s, '订小瓜', 0)
    if (mode === '撤派') act(s, '店员订瓜', 0)
    if (mode === '缺款') s.money = 2.49
    if (mode === '留款') {
      s.money = 2.5
      act(s, '代订留款', 0)
    }
    if (mode === '改大单') s.book.queue[0].qty = s.book.queue[0].left = 25
    if (mode === '寄售') {
      s.money = 7.49
      s.supply.stock = s.supply.consigned = 1
      s.supply.stockLots = [{ due: true, through: 3 }]
      s.book.queue[0].qty = s.book.queue[0].left = 7
    }
    tick(s, 6)
    assert.equal(s.ledger.caseOrders?.mini, undefined, mode)
    assert.equal(
      s.ledger.flows.订小瓜,
      mode === '手订' ? -250 : undefined,
      mode,
    )
    assert.equal(
      s.ledger.flows.订瓜,
      mode === '改大单' ? -2400 : undefined,
      mode,
    )
  }
})

test('寄售瓜付不起时，黄篮能救一杯，否则跟单交还店主，不无限等小禾', () => {
  for (const balance of [0, 2.49, 2.5, 5]) {
    const s = fresh()
    s.money = 24 + balance
    for (const id of ['请备料员', '店员订瓜', '接单开关', '接单开关'])
      act(s, id, 0)
    s.tea = 3000
    s.teaDate = 360
    tick(s, 2)
    const [id, line] = guide(s)
    if (balance < 2.5) {
      assert.equal(id, '取瓜')
      assert.match(line, /欠款/)
      assert.equal(s.money, balance)
      act(s, id, 0)
      assert.equal(s.hands[0].tool, '整瓜')
      assert.ok(s.money < 0)
    } else {
      assert.match(line, /等小禾/)
      tick(s, 24)
      assert.equal(s.melon, balance === 5 ? 5 : 2)
      assert.equal(s.money, 0)
      assert.equal(s.supply.consigned, balance === 5 ? 1 : 2)
    }
  }
})
