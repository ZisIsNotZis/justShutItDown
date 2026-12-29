import { act, tick, fresh, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { runAccounts } from '../../tools/sim/simulate-accounts.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { guide } from '../../src/guide.js'
import { menu } from '../../src/drinks.js'
import {
  menuBlock,
  remainingFor,
  overDaily,
  reserveDaily,
} from '../../src/daily-limit.js'
import { rearHint } from '../../src/drinks-view.js'
test('两杯外卖不能挤进一杯余量，整单不打印，开门单和已接单不变', () => {
  const s = fresh()
  assert.match(act(s, '限售jasmine', 0), /开门/)
  s.book.locals = 10
  act(s, '接单开关', 0)
  act(s, '限售jasmine', 0)
  tick(s, 27)
  assert.equal(s.book.remaining.jasmine, 1)
  assert.equal(s.book.serial, 1)
  assert.equal(s.printer.roll.length, 1)
  assert.deepEqual(s.ledger.limited, { jasmine: 2 })
})
test('混单只缺一款也不能扣其他款，原有熟客买两杯遇余一杯不堵后客', () => {
  const s = fresh()
  s.book.locals = 8
  act(s, '接单开关', 0)
  act(s, '限售jasmine', 0)
  act(s, '限售melon', 0)
  tick(s, 27)
  assert.deepEqual(s.book.remaining, { jasmine: 0, melon: 0 })
  assert.equal(s.book.queue[1].qty, 4)
  s.book.people = {
    小区保安: { back: 1, drink: 'latte', ice: true, streak: 2, sugar: 1 },
  }
  act(s, '限售latte', 0)
  tick(s, 26)
  assert.notEqual(s.book.queue.at(-1).guest, '小区保安')
  assert.equal(s.book.remaining.latte, 1)
  const t = fresh()
  t.book.locals = 2
  act(t, '接单开关', 0)
  act(t, '限售jasmine', 0)
  act(t, '限售latte', 0)
  tick(t, 27)
  t.book.locals = 8
  tick(t, 26)
  assert.deepEqual(t.ledger.limited, { jasmine: 4 })
  assert.equal(t.book.remaining.latte, 1)
})
test('候补到店不扣，读档后转正才扣，过期取消也不自动恢复余量', () => {
  let s = fresh()
  s.book.trust = 10
  act(s, '接单开关', 0)
  act(s, '限售boba', 0)
  tick(s, 60)
  assert.equal(s.book.waiting.drink, 'boba')
  assert.equal(s.book.remaining.boba, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  s.hands[0] = { tea: 300, ice: true, fruit: true, hits: 4, lid: true }
  act(s, '选签1/1', 0)
  act(s, '窗口', 0)
  assert.equal(s.book.remaining.boba, 0)
  assert.equal(s.ledger.fromTail, 1)
  act(s, '接单开关', 0)
  tick(s, 240)
  assert.equal(s.book.remaining.boba, 0)
})
test('双席共用限售牌，持杯不改，四杯再点解除', () => {
  const s = room()
  const use = (seat, id) => command(s, seat, { id, h: 0 })
  use(1, '接单开关')
  use(0, '取杯')
  assert.match(use(0, '限售melon'), /空手/)
  for (let i = 0; i < 5; i++) use(1, '限售melon')
  assert.equal(s.book.remaining.melon, undefined)
  use(1, '限售melon')
  tick(s, 27)
  assert.equal(s.book.remaining.melon, 0)
})
test('第八天收尾限售三杯，双份珍珠算一杯，减少报废且不重开茶奶珠', () => {
  const s = runAccounts({ parallel: true, hold: true, sellRemainder: true })
  const d = s.history[0]
  assert.deepEqual(
    [d.cups, d.net, d.wasteTea, d.wasteMilk, d.wastePearls],
    [15, 8897, 100, 130, 0],
  )
  assert.equal(d.water, 6)
  assert.equal(d.flows.糖浆, -130)
  assert.deepEqual(s.book.remaining, { latte: 0, boba: 0 })
  act(s, '次日', 0)
  assert.equal(s.book.remaining, undefined)
  assert.equal(s.book.people.楼上会计.back, 11)
})

test('最后一款售罄先做老单，读档后按紫牌补售，保留停单状态', () => {
  let s = fresh()
  for (const key in menu)
    if (key !== 'melon' && !menu[key].blended) act(s, '下架' + key, 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  s.book.remaining = { melon: 0 }
  assert.ok(s.book.queue.length)
  assert.notEqual(guide(s)[0], '下架melon')
  s.book.queue = []
  s.served = 1
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(guide(s)[0], '下架melon')
  assert.match(guide(s)[1], /Shift.*紫牌/)
  for (let n = 1; n <= 5; n++) {
    const tip = rearHint(s, '下架melon')
    assert.ok(tip.includes(n === 5 ? '取消限售' : '再接 ' + n + ' 杯'))
    act(s, '限售melon', 0)
    assert.equal(menuBlock(s), undefined)
    assert.equal(guide(s)[0], '接单开关')
    assert.equal(s.book.accepting, false)
  }
  act(s, '下架melon', 0)
  assert.equal(guide(s)[0], '上架jasmine')
  act(s, guide(s)[0], 0)
  assert.equal(menuBlock(s), undefined)
})
test('混单奶量整单核算，缺奶不占纯茶，足量扣两份', () => {
  for (const m of Object.values(menu)) if (m.milk) assert.equal(m.milk, 130)
  for (const cap of [1, 2]) {
    const s = fresh()
    s.book.locals = 8
    act(s, '接单开关', 0)
    act(s, '限售jasmine', 0)
    for (let i = 0; i < cap; i++) act(s, '共奶latte', 1)
    tick(s, 27)
    assert.equal(s.book.milkLimit, cap === 1 ? 1 : 0)
    assert.equal(s.book.remaining.jasmine, cap === 1 ? 1 : 0)
    assert.equal(s.ledger.milkLimited ?? 0, cap === 1 ? 4 : 0)
    assert.equal(s.book.queue.length, cap)
  }
})

test('共限不随单款上下架消失，售罄引导同时指出两道限制，跨日解除', () => {
  const s = runAccounts({ parallel: true, hold: true, sellRemainder: 'shared' })
  assert.equal(s.book.milkLimit, 0)
  assert.equal(s.history[0].cups, 15)
  act(s, '次日', 0)
  assert.equal(s.book.milkLimit, undefined)
  const t = fresh()
  act(t, '接单开关', 0)
  for (const key of Object.keys(menu))
    if (key !== 'latte') act(t, '下架' + key, 0)
  act(t, '共奶latte', 1)
  act(t, '下架latte', 0)
  act(t, '上架latte', 0)
  assert.equal(t.book.milkLimit, 1)
  t.book.milkLimit = 0
  t.book.remaining = { latte: 0 }
  assert.match(menuBlock(t).action, /右键.*左键/)
  for (let i = 0; i < 7; i++) act(t, '共奶latte', 1)
  assert.equal(t.book.milkLimit, undefined)
  assert.equal(t.book.remaining.latte, 0)
})

test('一勺不接双份，拒单不扣奶和单款，也不打印；补一勺可接', () => {
  for (const cap of [1, 2]) {
    let s = runAccounts({ parallel: true, hold: true, beforeTail: true })
    for (const id of ['下架jasmine', '限售boba', '共奶latte', '共珠boba'])
      act(s, id, 1)
    if (cap === 2) act(s, '共珠boba', 1)
    s = restore(JSON.parse(JSON.stringify(s)))
    const serial = s.book.serial
    act(s, '接单开关', 0)
    tick(s, 19)
    assert.equal(s.book.serial - serial, cap - 1)
    assert.equal(s.book.queue.length, cap - 1)
    assert.equal(s.ledger.pearlLimited ?? 0, 2 - cap)
    assert.equal(s.book.pearlLimit, 2 - cap)
    assert.equal(s.book.milkLimit, 2 - cap)
    assert.equal(s.book.remaining.boba, 2 - cap)
  }
})
test('双珠暖茉莉每杯两勺，混合单按配方扣，珠奶与单款均生效', () => {
  const s = fresh()
  act(s, '上架hotPearl', 0)
  act(s, '接单开关', 0)
  act(s, '共珠hotPearl', 1)
  assert.equal(remainingFor(s.book, 'hotPearl'), 0)
  assert.equal(remainingFor(s.book, 'boba'), 1)
  assert.equal(remainingFor(s.book, 'boba', true), 0)
  const order = {
    qty: 3,
    items: [
      { drink: 'hotPearl' },
      { drink: 'boba', extraPearls: true },
      { drink: 'jasmine' },
    ],
  }
  act(s, '共奶latte', 1)
  act(s, '限售jasmine', 0)
  for (let i = 0; i < 2; i++) act(s, '共珠boba', 1)
  assert.ok(overDaily(s, order))
  assert.equal(s.book.pearlLimit, 3)
  act(s, '共珠hotPearl', 1)
  assert.equal(overDaily(s, order), false)
  reserveDaily(s.book, order)
  assert.deepEqual(
    [s.book.pearlLimit, s.book.milkLimit, s.book.remaining.jasmine],
    [0, 0, 0],
  )
  for (const key in menu) if (key !== 'hotPearl') act(s, '下架' + key, 0)
  assert.match(menuBlock(s).action, /右键补 2 勺/)
  act(s, '共珠hotPearl', 1)
  assert.match(menuBlock(s).action, /右键补 1 勺/)
  act(s, '共珠hotPearl', 1)
  assert.equal(menuBlock(s), undefined)
  for (let i = 0; i < 5; i++) act(s, '共珠hotPearl', 1)
  assert.equal(s.book.pearlLimit, undefined)
})
test('按勺收尾不多煮一锅，次日解除', () => {
  const s = runAccounts({ parallel: true, hold: true, sellRemainder: 'scoop' })
  assert.equal(s.book.pearlLimit, 0)
  assert.equal(s.history[0].wastePearls, 0)
  act(s, '次日', 0)
  assert.equal(s.book.pearlLimit, undefined)
})
