import { shortageReport } from '../../src/rack.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { room, command, asSeat } from '../../src/coop.js'
import { handoffs } from '../../src/handoff.js'
import { act, tick } from '../../src/shop.js'
import { packaging } from '../../src/packaging.js'
import { filmIntent, filmHint } from '../../src/film.js'
import { shortage } from '../../src/cup-stock.js'
import { packingIntent, openerHint } from '../../src/packing.js'
import { bagsLeft } from '../../src/bag-stock.js'

function setup() {
  const s = room()
  s.positions[0].yaw = -Math.PI / 2
  s.positions[1].yaw = Math.PI / 2
  s.money = 300
  act(s, '撑袋架', 0)
  return s
}
function pass(s, seat, h) {
  const p = handoffs(s, () => true)
  assert.equal(p.use(seat, h), '')
  const o = p.view(1 - seat)
  assert.match(p.use(1 - seat, 1 - h, o.seq), /接到/)
  assert.match(p.use(1 - seat, 1 - h, o.seq), /取消/)
}

test('双人接力搬杯袋，预付袋部分装架，读档退余袋，账和货不变', () => {
  let s = setup()
  act(s, '订杯', 0)
  act(s, '订袋', 0)
  tick(s, 20)
  act(s, '收袋', 0)
  act(s, '收杯', 1)
  function checkPrice() {
    const { cups, bags } = shortageReport(
      s,
      { cups: 124, milk: 0, tea: 0, fruit: 0 },
      31,
    ).quote
    assert.deepEqual([cups.cents, bags.cents], [2010, 275])
  }
  checkPrice()
  const bill = packaging(s)
  assert.equal(bill.cups.left, 30)
  assert.equal(bill.bags.left, 20)
  pass(s, 0, 0)
  pass(s, 0, 1)
  assert.match(openerHint(s), /搭档拿着预付袋/)
  assert.match(shortage(s, 11), /搭档手里有十只装/)
  checkPrice()
  s.opener.left = 3
  asSeat(s, 1, () => {
    checkPrice()
    assert.match(openerHint(s), /右键补入 7 只预付袋.*余 3 只退回后场/)
    act(s, '取杯', 0)
    act(s, '撑袋架', 1)
  })
  assert.equal(s.opener.paid, 7)
  assert.equal(s.cupStock, 10)
  s = room(JSON.parse(JSON.stringify(s)))
  assert.equal(s.partner.hands[1].count, 3)
  checkPrice()
  pass(s, 1, 1)
  act(s, '收袋', 0)
  assert.equal(s.bagDock.left, 13)
  checkPrice()
  assert.deepEqual(packaging(s), bill)
})

test('绿带袋跨手退架不收费，袋数变动或脏手不能沿用旧递接', () => {
  const s = setup()
  act(s, '整摞袋', 0)
  const p = handoffs(s, () => true)
  p.use(0, 0)
  const o = p.view(1)
  s.partner.dirty[1] = true
  assert.match(p.use(1, 1, o.seq), /洗/)
  s.partner.dirty[1] = false
  s.opener.left = 4
  act(s, '撑袋架', 0)
  assert.match(p.use(1, 1, o.seq), /取消/)
  pass(s, 0, 0)
  asSeat(s, 1, () => act(s, '整摞袋', 1))
  assert.equal(bagsLeft(s), 14)
  assert.equal(s.ledger.flows.打包袋, undefined)
})

test('送出包材后旧按键不能再买一包杯或切换补袋派工', () => {
  const s = setup()
  act(s, '请店员', 0)
  act(s, '整包杯', 0)
  act(s, '整摞袋', 1)
  const clicks = ['整包杯', '撑袋架'].map((id, h) => ({
    id,
    h,
    bagIntent: packingIntent(s, id, h),
  }))
  const money = s.money
  pass(s, 0, 0)
  pass(s, 0, 1)
  for (const click of clicks) {
    s.positions[0].x = click.h ? 3.7 : -1.78
    assert.match(command(s, 0, click), /包材换手/)
  }
  assert.equal(s.money, money)
  assert.ok(!s.opener.restock)
})

test('卷膜先让出柜角再递，接到后装仓不二次扣费', () => {
  const s = setup()
  for (const id of ['摇茶机', '装压盖', '改装封膜']) act(s, id, 0)
  act(s, '压盖开关', 1)
  const money = s.money
  const p = handoffs(s, () => true)
  s.positions = [
    { x: 2.4, z: 2.59, yaw: -Math.PI * 0.75 },
    { x: 3.31, z: 3.3, yaw: Math.PI * 0.25 },
  ]
  assert.match(p.use(0, 1), /柜角/)
  s.positions = [
    { x: -0.65, z: 1.54, yaw: -Math.PI / 2 },
    { x: 0.1, z: 1.54, yaw: Math.PI / 2 },
  ]
  assert.match(p.use(0, 1), /退半步/)
  s.positions[1].x = 0.65
  pass(s, 0, 1)
  assert.match(filmHint(s), /搭档拿着备用卷/)
  const id = '压盖开关'
  const filmAction = asSeat(s, 1, () => filmIntent(s, id, 0))
  assert.equal(filmAction, 'return')
  pass(s, 1, 0)
  assert.match(command(s, 1, { id, h: 0, filmAction }), /卷膜或手上物品有变/)
  pass(s, 0, 1)
  asSeat(s, 1, () => act(s, '左盖仓', 0))
  assert.equal(s.shaker.feed[11], 25)
  assert.equal(s.money, money)
  assert.equal(s.ledger.filmRolls, 1)
})
