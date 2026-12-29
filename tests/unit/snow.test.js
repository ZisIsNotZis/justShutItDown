import { enqueue } from '../../src/labels.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { snowOrder } from '../../tools/sim/simulate-snow.mjs'
import { latteMorning } from '../../tools/sim/simulate-regular.mjs'
import { errorFor, stratified, volume, snowHint } from '../../src/drinks.js'
import { room, command } from '../../src/coop.js'
function prep(s = snowOrder()) {
  latteMorning(s)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  for (const id of ['糖泵', '加冰', '鲜奶', '糖泵']) act(s, id, 0)
  act(s, 8, 0)
  act(s, '取杯', 0)
  act(s, 1, 0)
  act(s, '茶阀', 0)
  tick(s, 2.75)
  act(s, '茶阀', 0)
  act(s, 1, 0)
  return s
}
function pour(s, n = 22) {
  for (let i = 0; i < n; i++) {
    tick(s, 0.1)
    act(s, '分茶8', 0, 0.1)
  }
}
test('奶糖冰底缓倒，停手读档后继续，早到期的奶和茶取较早期限', () => {
  let s = prep()
  const until = Math.min(s.hands[0].until, s.slots[8].until)
  pour(s, 9)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 2)
  assert.ok(Math.abs(s.slots[8].topTea - 90) < 1e-6)
  pour(s, 14)
  const c = s.slots[8]
  assert.equal(c.until, until)
  assert.ok(Math.abs(volume(c) - 430) < 1e-6)
  assert.equal(s.hands[0].tea, 0)
  assert.equal(s.tea, 2780)
  assert.equal(s.kitchen.milk, 650)
  assert.ok(stratified(c))
  act(s, 8, 1)
  act(s, '封杯', 1)
  assert.equal(errorFor(c, c.label), '')
  assert.match(snowHint(c), /别摇/)
  act(s, '出餐', 1)
  assert.equal(s.ledger.flows.售茶, 1000)
  assert.equal(s.book.people['一中小周'].drink, 'snow')
})
test('直冲与缓倒用料相同，直冲被退回，读档后也不能揭签或再卖', () => {
  const s = prep()
  act(s, 8, 1)
  act(s, 1, 1)
  act(s, '茶阀', 1)
  tick(s, 2.75)
  act(s, '茶阀', 1)
  act(s, 1, 1)
  act(s, '封杯', 1)
  const c = s.hands[1]
  assert.match(act(s, '出餐', 1), /雪线/)
  assert.equal(s.ledger.errors, 1)
  assert.equal(s.served, 0)
  const t = restore(JSON.parse(JSON.stringify(s)))
  for (const action of ['标签机', '摇匀', '出餐'])
    assert.match(act(t, action, 1), /客退杯/)
  act(t, '倒掉', 1)
  assert.equal(t.printer.roll.length, 1)
  assert.equal(t.printer.roll[0].id, c.label.id)
})
test('交付前双手换签，原签可贴新杯，摇匀后只收鲜奶茶的钱', () => {
  let s = prep()
  pour(s)
  act(s, 8, 1)
  act(s, '封杯', 1)
  act(s, '摇匀', 1)
  act(s, 8, 0)
  const old = s.hands[1].label
  const next = {
    ...s.book.queue[0],
    id: ++s.book.serial,
    drink: 'latte',
    guest: '街坊',
  }
  s.book.queue.push(next)
  enqueue(s, next)
  tick(s, 0.3)
  act(s, '标签机', 0)
  assert.match(act(s, '标签机', 1), /改贴/)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(s.hands[0].strip[0], old)
  assert.equal(s.hands[1].label.id, next.id)
  act(s, 8, 0)
  assert.equal(s.slots[8].label.id, old.id)
  assert.match(errorFor(s.hands[1], next), /没摇匀/)
  for (let i = 0; i < 3; i++) {
    tick(s, 0.25)
    act(s, '摇匀', 1)
  }
  act(s, '出餐', 1)
  assert.equal(s.ledger.flows.售茶, 900)
  assert.equal(s.ledger.errors, 0)
  assert.deepEqual(
    s.book.queue.map((o) => o.id),
    [old.id],
  )
})
test('分层跟着杯走，揭签换签与摇一下再放回不能恢复', () => {
  const s = prep()
  pour(s)
  act(s, 8, 1)
  const c = s.hands[1]
  act(s, '标签机', 1)
  assert.ok(stratified(c))
  act(s, '封杯', 1)
  act(s, '摇匀', 1)
  assert.equal(stratified(c), false)
  tick(s, 0.3)
  act(s, '标签机', 1)
  assert.match(errorFor(c, c.label), /摇成/)
})
test('雪线签在摇茶机上保持原样，阿满按签交付', () => {
  const s = prep()
  s.money = 110
  pour(s)
  act(s, '摇茶机', 1)
  act(s, 8, 1)
  act(s, '封杯', 1)
  act(s, 11, 1)
  assert.ok(s.shaker)
  assert.deepEqual(s.shaker.jobs, {})
  act(s, '请店员', 1)
  tick(s, 10)
  assert.equal(s.shaker.finished, 0)
  assert.equal(s.staff.served, 1)
  assert.equal(s.ledger.errors, 0)
})
test('两席先倒后补冰无法伪造分层，未贴签时按工艺制作也保留分层', () => {
  const s = room(prep())
  s.positions[1].x = 0.76
  command(s, 1, { id: 8, h: 0 })
  s.positions[1].x = -1.7
  command(s, 1, { id: '标签机', h: 0 })
  s.positions[1].x = 0.76
  command(s, 1, { id: 8, h: 0 })
  pour(s)
  assert.ok(stratified(s.slots[8]))
  const t = prep()
  t.slots[8].ice = false
  pour(t)
  act(t, 8, 1)
  act(t, '加冰', 1)
  assert.match(errorFor(t.hands[1], t.hands[1].label), /雪线/)
})
test('下架雪线不影响原鲜奶茶', () => {
  const s = fresh()
  s.book.locals = 5
  act(s, '下架snow', 0)
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 79)
  assert.equal(s.ledger.unlisted, 2)
  assert.deepEqual(
    s.book.queue.map((o) => o.drink),
    ['boba', 'latte'],
  )
})

test('珍珠雪线同料不同工序，先落珠能分层，后补打散可改贴匹配的珍珠鲜奶茶', () => {
  for (const early of [true, false]) {
    const s = prep(snowOrder(true))
    s.kitchen.pot = { stage: 'ready', end: s.time, left: 3 }
    const add = () => {
      act(s, 8, 1)
      act(s, '珍珠锅', 1)
      act(s, 8, 1)
    }
    if (early) add()
    pour(s)
    if (!early) add()
    act(s, 8, 1)
    const c = s.hands[1]
    assert.equal(volume(c), 475)
    assert.equal(c.pearls, 1)
    assert.equal(stratified(c), early)
    assert.equal(s.kitchen.pot.left, 2)
    if (early) {
      act(s, '封杯', 1)
      act(s, '出餐', 1)
      assert.equal(s.ledger.flows.售茶, 1100)
      continue
    }
    assert.match(errorFor(c, c.label), /珍珠最后倒/)
    assert.match(snowHint(c), /珍珠鲜奶茶签/)
    act(s, '封杯', 1)
    act(s, 8, 0)
    const next = {
      ...s.book.queue[0],
      id: ++s.book.serial,
      guest: '同桌',
      drink: 'boba',
    }
    s.book.queue.push(next)
    enqueue(s, next)
    tick(s, 0.3)
    act(s, '标签机', 0)
    assert.match(act(s, '标签机', 1), /改贴/)
    assert.equal(s.hands[0].strip[0].drink, 'pearlSnow')
    for (let i = 0; i < 4; i++) {
      tick(s, 0.25)
      act(s, '摇匀', 1)
    }
    act(s, '出餐', 1)
    assert.equal(s.ledger.flows.售茶, 1000)
    assert.equal(s.book.queue[0].drink, 'pearlSnow')
  }
})
test('双份雪线按第二勺的落点判分层，混层只能改贴匹配的双份奶茶', () => {
  for (const early of [true, false]) {
    const s = prep(snowOrder(true, true))
    s.kitchen.pot = { stage: 'ready', end: s.time, left: 3 }
    const add = () => {
      act(s, 8, 1)
      act(s, '珍珠锅', 1)
      act(s, 8, 1)
    }
    const c = s.slots[8]
    assert.ok(c.label.extraPearls)
    assert.match(snowHint(c), /两勺/)
    add()
    assert.match(snowHint(c), /再加一勺/)
    if (early) add()
    pour(s, 18)
    if (!early) {
      assert.match(errorFor(c, c.label), /双份珍珠/)
      assert.match(snowHint(c), /补珠会混层/)
      add()
    }
    assert.equal(s.kitchen.pot.left, 1)
    assert.equal(volume(c), 480)
    assert.equal(stratified(c), early)
    if (!early) {
      assert.match(errorFor(c, c.label), /珍珠最后倒/)
      assert.match(snowHint(c), /双份珍珠鲜奶茶签/)
      continue
    }
    act(s, 8, 1)
    act(s, '封杯', 1)
    act(s, '出餐', 1)
    assert.equal(s.ledger.flows.售茶, 1200)
    assert.ok(s.book.people['楼上会计'].extraPearls)
  }
})
