import { openerHint } from '../../src/packing.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { festivalMorning } from '../../tools/sim/simulate-festival.mjs'
import { reload } from '../../tools/sim/simulate-sports.mjs'
import { act, tick } from '../../src/shop.js'
import { shelfMotion } from '../../src/bottle-motion.js'
import { tasks } from '../../src/hygiene.js'
import { room, command } from '../../src/coop.js'

function setup() {
  const s = festivalMorning()
  act(s, '撑袋架', 0)
  assert.match(act(s, '撑袋架', 1), /先请/)
  act(s, '请店员', 0)
  act(s, '撑袋架', 1)
  tick(s, 4)
  assert.equal(s.opener.left, 0)
  assert.equal(s.staff.hands[0], null)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  return s
}
function carrying() {
  const s = setup()
  for (let i = 0; i < 60 && !s.staff.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[0]?.count, 10)
  assert.equal(s.opener.left, 0)
  return reload(s)
}
test('阿满取一摞后读档，蹲下装架，装满不再拿，开袋时才扣耗材', () => {
  const s = carrying()
  assert.ok(s.staff.walked > 1)
  assert.ok(shelfMotion(s, s.staff)?.drop > 0.4)
  tick(s, 5)
  assert.equal(s.opener.left, 10)
  assert.equal(s.staff.sleeves, 1)
  assert.equal(s.staff.hands[0], null)
  assert.equal(s.ledger.flows.打包袋, undefined)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], { tea: 380, lid: true })
  act(s, '甲位', 0)
  assert.equal(s.opener.left, 9)
  assert.equal(s.ledger.flows.打包袋, -25)
  tick(s, 5)
  assert.equal(s.staff.sleeves, 1)
})
test('撤派、暂停、撤单、玩家抢先补架都退回袋摞，不丢在手里', () => {
  for (const what of ['撑袋架', '请店员', '撤单', '手动']) {
    const s = carrying()
    if (what === '撤单') {
      s.book.queue = []
      assert.ok(tasks(s).some((t) => t.includes('退回袋摞')))
    } else if (what === '手动') {
      act(s, '整摞袋', 1)
      act(s, '撑袋架', 1)
    } else act(s, what, 1)
    tick(s, 6)
    assert.equal(s.staff.sleeves, undefined, what)
    assert.equal(s.staff.hands[0], null, what)
    assert.equal(s.opener.left, what === '手动' ? 10 : 0)
    assert.equal(s.ledger.flows.打包袋, undefined)
  }
})
test('最后一袋已放在取餐台或搭档手里，空架不用再补', () => {
  const s = room(setup())
  s.book.queue[0].left = 4
  command(s, 1, { id: '打包袋', h: 0 })
  tick(s, 5)
  assert.equal(s.opener.left, 0)
  command(s, 1, { id: '乙位', h: 0 })
  tick(s, 5)
  assert.equal(s.opener.left, 0)
  assert.equal(s.staff.sleeves, undefined)
})
test('联机补架不能隔店派工，两人同时停派不反向开启', () => {
  const s = room(setup())
  const change = (seat) =>
    command(s, seat, { id: '撑袋架', station: '阿满补袋', h: 1 })
  assert.match(change(0), /太远/)
  s.positions[0].x = 3.18
  s.positions[1].x = 4
  change(0)
  assert.equal(s.opener.restock, false)
  assert.match(change(1), /重新/)
  assert.equal(s.opener.restock, false)
  assert.match(command(s, 1, { id: '整摞袋', h: 0 }), /袋/)
  tick(s, 4)
  assert.equal(s.staff.sleeves, undefined)
})
test('阿满去后场取预付袋，读档后装架，撤派原路退回', () => {
  const s = setup()
  s.bagDock = { left: 20, eta: 0 }
  for (let i = 0; i < 130 && !s.staff.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[0]?.paid, true)
  assert.ok(s.staff.z > 2)
  assert.equal(s.bagDock.left, 10)
  const t = reload(s)
  act(t, '撑袋架', 1)
  tick(t, 8)
  assert.equal(t.bagDock.left, 20)
  assert.equal(t.staff.hands[0], null)
  tick(s, 12)
  assert.equal(s.opener.paid, 10)
  assert.equal(s.staff.sleeves, 1)
})
test('阿满到后场订一件，途中读档，货到再搬，不花两次钱', () => {
  const s = setup()
  assert.match(act(s, '订袋', 1), /十三/)
  tick(s, 8)
  assert.ok(s.bagDock?.eta > 0, s.staff.task)
  assert.equal(s.opener.left, 0)
  const t = reload(s)
  tick(t, 30)
  assert.equal(t.opener.paid, 10)
  assert.equal(t.bagDock.left, 10)
  assert.equal(t.ledger.flows.打包袋, -300)
  act(t, '撑袋架', 1)
  assert.ok(!t.opener.autoBuy)
})
test('十二只散袋刚好三元，十三只才预付，扣除架内余量', () => {
  const s = setup()
  act(s, '订袋', 1)
  s.book.queue[0].left = 52
  s.opener.left = 1
  tick(s, 8)
  assert.ok(!s.bagDock)
  s.opener.left = 0
  tick(s, 8)
  assert.equal(s.ledger.flows.打包袋, -300)
})
test('同一张收袋牌两席同时委托，只开一次', () => {
  const s = room(setup())
  s.positions[0].x = -1.2
  s.positions[1].x = -1.9
  const delegate = (seat) =>
    command(s, seat, { id: '订袋', h: 1, station: '自己订袋' })
  assert.match(delegate(0), /十三/)
  assert.match(delegate(1), /重新/)
  assert.ok(s.opener.autoBuy)
})
test('现金不足或跑到一半停订，阿满改搬散袋，预付账保持空白', () => {
  for (const cancel of [true, false]) {
    const s = setup()
    act(s, '订袋', 1)
    if (cancel) {
      tick(s, 0.2)
      assert.equal(s.staff.target, '订袋')
      assert.match(act(s, '订袋', 1), /只搬/)
    } else s.money = 2.99
    tick(s, 12)
    assert.equal(s.opener.left, 10)
    assert.ok(!s.bagDock)
    assert.equal(s.ledger.flows.打包袋, undefined)
  }
})

test('搭档手上的折袋按只抵扣，余缺十二只搬散袋、十三只整订', () => {
  for (const [left, expected] of [
    [40, '够用'],
    [88, '散袋'],
    [92, '整订'],
  ]) {
    const s = room(setup())
    s.book.queue[0].left = left
    act(s, '订袋', 1)
    assert.match(command(s, 1, { id: '整摞袋', h: 0 }), /袋/)
    assert.equal(s.partner.hands[0].count, 10)
    tick(s, 35)
    assert.equal(s.partner.hands[0].count, 10)
    assert.equal(s.opener.left, expected === '够用' ? 0 : 10, expected)
    assert.equal(s.opener.paid || 0, expected === '整订' ? 10 : 0)
    assert.equal(s.ledger.flows.打包袋, expected === '整订' ? -300 : undefined)
  }
})

test('最后十只蓝带袋拿走后仍能补散袋，不在后场循环订货', () => {
  const s = setup()
  s.bagDock = { left: 10, eta: 0 }
  act(s, '收袋', 0)
  act(s, '订袋', 1)
  tick(s, 15)
  assert.equal(s.opener.left, 10)
  assert.equal(s.hands[0].count, 10)
  assert.equal(s.bagDock.left, 0)
  assert.equal(s.ledger.flows.打包袋, undefined)
})

test('阿满搬袋途中玩家抢先装架，提示切换，蓝带原路退库', () => {
  const s = setup()
  s.bagDock = { left: 20, eta: 0 }
  for (let i = 0; i < 150 && s.staff.task !== '补袋入架'; i++) tick(s, 0.1)
  assert.match(openerHint(s), /阿满正送来预付袋 ×10/)
  act(s, '整摞袋', 0)
  assert.match(openerHint(s), /阿满正送来.*左键补入 10 只散袋/)
  act(s, '撑袋架', 0)
  assert.doesNotMatch(openerHint(s), /正送来/)
  tick(s, 12)
  assert.equal(s.bagDock.left, 20)
  assert.equal(s.opener.left, 10)
  assert.equal(s.staff.hands[0], null)
})
