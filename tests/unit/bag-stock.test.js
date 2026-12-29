import { openerHint } from '../../src/packing.js'
import { guide } from '../../src/guide.js'
import { closingGuide } from '../../src/closing-guide.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { bagsLeft } from '../../src/bag-stock.js'

test('两席取完两摞不能再散取，未装架先保留退袋位置，读档续补', () => {
  let s = room()
  s.positions[0].x = 2.85
  s.positions[1].x = 1.95
  act(s, '撑袋架', 0)
  for (const seat of [0, 1]) command(s, seat, { id: '整摞袋', h: 0 })
  assert.equal(bagsLeft(s), 0)
  tick(s, 30)
  assert.match(act(s, '打包袋', 1), /余 0 袋/)
  assert.equal(s.ledger.flows.打包袋, undefined)
  assert.equal(s.hands[1], null)
  act(s, '撑袋架', 0)
  tick(s, 8)
  s = room(JSON.parse(JSON.stringify(s)))
  assert.equal(s.bagStock.eta, 10)
  tick(s, 10)
  assert.equal(bagsLeft(s), 10)
  command(s, 1, { id: '整摞袋', h: 0 })
  assert.equal(bagsLeft(s), 20)
  assert.equal(s.opener.left, 10)
})
test('半摞退回，散袋经过甲位仍可原价退，少一只不能拿十只', () => {
  const s = fresh()
  s.opener = { left: 3, used: 7 }
  act(s, '整摞袋', 0)
  act(s, '撑袋架', 0)
  act(s, '打包袋', 1)
  act(s, '甲位', 1)
  assert.match(act(s, '整摞袋', 1), /余 9 袋/)
  tick(s, 36)
  assert.equal(bagsLeft(s), 9)
  act(s, '整摞袋', 0)
  act(s, '甲位', 1)
  act(s, '打包袋', 1)
  assert.equal(bagsLeft(s), 13)
  assert.equal(s.ledger.flows.打包袋 || 0, 0)
})
test('旧档手中和台上未用袋共占退袋位，补两趟支持长帧', () => {
  const s = fresh()
  act(s, '打包袋', 0)
  act(s, '甲位', 0)
  act(s, '打包袋', 1)
  delete s.bagStock
  restore(s)
  assert.equal(bagsLeft(s), 18)
  const t = fresh()
  t.bagStock = { left: 0 }
  tick(t, 35)
  assert.deepEqual(t.bagStock, { left: 10, eta: 1 })
  tick(t, 1)
  assert.deepEqual(t.bagStock, { left: 20 })
})
test('两席不能重复订袋，满架退余，预付折袋不抵前台散袋库存', () => {
  const s = room()
  act(s, '撑袋架', 0)
  assert.match(command(s, 1, { id: '订袋', h: 0 }), /太远/)
  s.positions[0].x = -1.2
  s.positions[1].x = -1.9
  for (const seat of [0, 1]) command(s, seat, { id: '订袋', h: 0 })
  assert.equal(s.ledger.flows.打包袋, -300)
  act(s, '收袋', 0)
  assert.equal(s.hands[0], null)
  tick(s, 18)
  for (const seat of [0, 1]) command(s, seat, { id: '收袋', h: 0 })
  assert.equal(s.bagDock.left, 0)
  act(s, '订袋', 1)
  assert.equal(s.ledger.flows.打包袋, -300)
  act(s, '整摞袋', 0)
  assert.equal(s.hands[0].paid, true)
  s.opener.left = 3
  act(s, '撑袋架', 0)
  assert.equal(s.opener.paid, 7)
  assert.equal(guide(s)[0], '收袋')
  assert.equal(closingGuide(s)[0], '收袋')
  assert.equal(s.hands[0].count, 3)
  act(s, '收袋', 0)
  command(s, 1, { id: '收袋', h: 0 })
  assert.equal(s.bagDock.left, 13)
  assert.equal(bagsLeft(s), 20)
})
test('打烊在途的预付袋次日到后架，存取不重新收费', () => {
  const s = fresh()
  for (const id of ['撑袋架', '订袋', '打烊', '次日']) act(s, id, 0)
  assert.equal(s.day, 2)
  const t = restore(JSON.parse(JSON.stringify(s)))
  act(t, '收袋', 1)
  act(t, '撑袋架', 1)
  assert.equal(t.opener.paid, 10)
  assert.equal(t.ledger.flows.打包袋, undefined)
})
test('跨夜预付和当班余袋分开列，退散袋不算用量，历史账不变', () => {
  const s = fresh()
  for (const id of [
    '撑袋架',
    '订袋',
    '打烊',
    '次日',
    '收袋',
    '撑袋架',
    '打包袋',
    '打包袋',
    '打烊',
  ])
    act(s, id, 0)
  const [today, yesterday] = s.history
  assert.deepEqual(yesterday.bagSupply, {
    bought: 20,
    byStaff: 0,
    paidUsed: 0,
    loose: 0,
    rack: 0,
    dock: 20,
    transit: true,
  })
  assert.deepEqual(today.bagSupply, {
    bought: 0,
    byStaff: 0,
    paidUsed: 0,
    loose: 0,
    rack: 10,
    dock: 10,
    transit: false,
  })
  assert.equal(today.flows.打包袋 || 0, 0)
})

test('绿带补架前看见已付款配送和开袋价，到货后可改拿蓝带', () => {
  const s = fresh()
  act(s, '撑袋架', 0)
  act(s, '订袋', 0)
  act(s, '整摞袋', 0)
  assert.match(openerHint(s), /预付袋还有 18 秒到.*另扣 ¥0\.25/)
  tick(s, 19)
  assert.match(openerHint(s), /后场有预付袋.*另扣 ¥0\.25/)
  act(s, '整摞袋', 0)
  act(s, '收袋', 0)
  assert.match(openerHint(s), /补入 10 只预付袋/)
  assert.doesNotMatch(openerHint(s), /另扣/)
})
