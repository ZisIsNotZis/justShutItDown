import test from 'node:test'
import assert from 'node:assert/strict'
import { openingShop, fresh, act, tick } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { prepReport, prepPrice } from '../../src/prep-screen.js'
import { dockReady, rackPrice } from '../../src/rack.js'
import { packSave, unpackSave } from '../../src/saves.js'

function install(s) {
  s.money = 100
  act(s, '装备料屏', 0)
  act(s, '货架感应', 0)
}
test('货架感应须先装屏，双人只付一次，次日保留设备', () => {
  const s = room()
  assert.match(act(s, '货架感应', 0), /备料屏/)
  act(s, '装备料屏', 0)
  assert.match(act(s, '货架感应', 0), /需要/)
  s.money = rackPrice + 0.3
  act(s, '取杯', 0)
  assert.match(act(s, '货架感应', 0), /空手/)
  s.positions[0].x = 2.45
  s.positions[1].x = 3.35
  for (const seat of [1, 0]) command(s, seat, { id: '货架感应', h: 1 })
  assert.equal(s.money, 0)
  assert.equal(s.ledger.flows.设备, -100 * (rackPrice + prepPrice))
  assert.equal(s.prepPage, 'rack')
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.equal(s.prepPage, 'orders')
  act(s, '货架感应', 1)
  assert.equal(s.prepPage, 'rack')
})
test('收货灯跟着实物，搬出后门不再计箱，未入筐不计整瓜', () => {
  const s = openingShop(0)
  install(s)
  assert.equal(dockReady(s), true)
  const values = () => prepReport(s).cells.map((c) => c[1])
  assert.deepEqual(values(), ['0 升份', '3 盒', '0 颗', '15 袋', '—', '1 箱'])
  act(s, '收茶', 0)
  act(s, '茶包', 0)
  act(s, '收货', 0)
  assert.equal(dockReady(s), false)
  assert.deepEqual(values(), ['15 升份', '3 盒', '0 颗', '—', '—', '—'])
  act(s, '入筐', 0)
  act(s, '订三箱', 0)
  tick(s, 17.5)
  assert.equal(values()[5], '1 秒')
  tick(s, 0.5)
  assert.equal(values()[5], '3 箱')
  assert.equal(values()[2], '2 颗')
})
test('倒计时跨存档，到柜两盒只在收奶区，过期奶排除且提示', () => {
  let s = fresh()
  install(s)
  act(s, '订奶', 0)
  tick(s, 10)
  s = unpackSave(packSave(s))
  const cells = () => prepReport(s).cells
  assert.equal(cells()[4][1], '14 秒')
  tick(s, 14)
  assert.equal(cells()[4][1], '2 盒')
  assert.equal(cells()[1][1], '3 盒')
  act(s, '鲜奶', 0)
  act(s, '收奶', 0)
  assert.equal(cells()[1][1], '2 盒')
  assert.equal(cells()[4][1], '1 盒')
  act(s, '奶架', 0)
  s.dairy.shelf[0].through = s.day - 1
  assert.deepEqual(cells()[1], ['奶柜', '2 盒', '1 盒过期', true])
  assert.equal(s.dairy.shelf.length, 3)
  act(s, '奶架', 0)
  s.dairy.shelf[0].through = s.day
  assert.match(cells()[1][2], /今到期/)
})
