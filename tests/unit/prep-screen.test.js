import { resetStations } from '../../src/simulate-prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { prepDemand, prepReport, prepPrice } from '../../src/prep-screen.js'
import {
  classOrder,
  sportsMorning,
  startShift,
  reload,
} from '../../tools/sim/simulate-sports.mjs'
import { earned, open, serve } from '../../tools/sim/simulate-office.mjs'
import { clipId } from '../../src/labels.js'

test('两席共装一次，余额和空手限制，切屏不触发开门，设备跨日', () => {
  const s = room()
  assert.equal(prepReport(s), undefined)
  s.money = prepPrice - 1
  assert.match(act(s, '装备料屏', 0), /需要/)
  s.money = 30
  act(s, '取杯', 0)
  assert.match(act(s, '装备料屏', 0), /空手/)
  const before = s.money
  s.positions[0].x = 2.45
  s.positions[1].x = 3.35
  for (const seat of [1, 0]) command(s, seat, { id: '装备料屏', h: 1 })
  assert.equal(s.money, before - prepPrice)
  assert.equal(s.ledger.flows.设备, -100 * prepPrice)
  assert.equal(prepDemand(s).cups, 0)
  assert.equal(s.phase, 'prep')
  assert.match(act(s, '看余签', 1), /开门/)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.prepPage, 'orders')
  act(s, '看备料', 1)
  assert.equal(s.prepPage, 'gross')
})
test('六日预订合并单份和双份，未上架不预估，已接照算，撕签、退签和补印分别核对', () => {
  let s = sportsMorning()
  act(s, '装备料屏', 0)
  const full = {
    cups: 24,
    tea: 4800,
    milk: 3120,
    pearls: 36,
    fruit: 0,
    sugar: 36,
    ice: 24,
  }
  assert.deepEqual(prepDemand(s), full)
  assert.deepEqual(prepReport(s).cells[2], ['珍珠', '36 勺', '干珠 12 袋'])
  act(s, '下架boba', 0)
  assert.equal(prepDemand(s).cups, 0)
  act(s, '上架boba', 0)
  startShift(s)
  act(s, '下架boba', 0)
  act(s, '看余签', 0)
  const clip = clipId(s.printer.roll[12])
  act(s, clip, 1)
  assert.equal(prepDemand(s).pearls, 26)
  act(s, '看备料', 0)
  assert.deepEqual(prepDemand(s), full)
  s = reload(s)
  act(s, '看余签', 0)
  act(s, '标签机', 1)
  assert.deepEqual(prepDemand(s), full)
  act(s, '取杯', 1)
  act(s, clip, 1)
  assert.equal(prepDemand(s).tea, 4620)
  act(s, '倒掉', 1)
  assert.deepEqual(prepDemand(s), full)
  tick(s, 721)
  assert.equal(prepDemand(s).cups, 0)
})
test('小叶只接三十杯，交一杯后按余量算，未取签不等于待交杯', () => {
  const s = earned()
  act(s, '装备料屏', 0)
  assert.equal(prepDemand(s).cups, 100)
  act(s, '小叶接30', 0)
  assert.equal(prepDemand(s).tea, 9000)
  open(s)
  serve(s)
  act(s, '标签机', 1)
  assert.equal(prepDemand(s).fruit, 29)
  act(s, '看余签', 0)
  assert.equal(prepDemand(s).fruit, 24)
  assert.equal(s.book.accepting, false)
})
test('五单窗口含小叶，预估与开门实际出签一致，不把排不进的拍摄单算进去', () => {
  const s = earned()
  s.book.people = Object.fromEntries(
    ['小区保安', '一中小周', '楼上会计', '跑团老秦'].map((name) => [
      name,
      { drink: 'latte', sugar: 1, ice: false, reservedFrom: 1, back: s.day },
    ]),
  )
  s.book.photo = {
    reservedFrom: 2,
    back: s.day,
    party: [{ drink: 'snow', sugar: 2, ice: true }],
  }
  act(s, '装备料屏', 0)
  const plan = prepDemand(s)
  assert.equal(plan.cups, 116)
  open(s)
  assert.deepEqual(prepDemand(s), plan)
  act(s, '看余签', 0)
  assert.deepEqual(prepDemand(s), plan)
})

test('收尾合算运动会和小叶，改接五杯后与跨日实际出签一致', () => {
  const s = classOrder()
  act(s, '装备料屏', 0)
  act(s, '看明早', 0)
  assert.equal(prepDemand(s).pearls, 36)
  s.book.office = { qty: 100, take: 100 }
  act(s, '上架melon', 0)
  assert.equal(prepDemand(s).cups, 124)
  act(s, '小叶接5', 0)
  const expected = prepDemand(s)
  assert.equal(expected.cups, 29)
  act(s, '清锅', 0)
  resetStations(s)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  startShift(s)
  assert.deepEqual(prepDemand(s), expected)
  assert.equal(s.printer.roll.length, 29)
})
test('当日错过的运动会不带到明早，普通预订仍可顺延', () => {
  const s = sportsMorning()
  act(s, '下架boba', 0)
  startShift(s)
  act(s, '上架boba', 0)
  act(s, '装备料屏', 0)
  act(s, '看明早', 0)
  assert.equal(prepDemand(s).cups, 0)
  s.book.people['小区保安'] = {
    reservedFrom: 2,
    back: s.day,
    drink: 'boba',
    ice: true,
    sugar: 1,
  }
  assert.equal(prepDemand(s).cups, 4)
})

test('固定合算用订单页空手设置，主机检查位置，两人共享并且跨日保留', () => {
  const s = room()
  const pin = (h = 0) => command(s, 1, { id: '固定合算', h })
  s.positions[1].x = 3
  assert.match(pin(), /装备料屏/)
  act(s, '装备料屏', 0)
  assert.match(pin(), /先回订单/)
  act(s, '回订单', 0)
  s.positions[1].x = -3
  pin()
  assert.ok(!s.queuePrep)
  s.positions[1].x = 3
  s.partner.hands[0] = { tool: '捣棒' }
  assert.match(pin(), /空手/)
  s.partner.hands[0] = null
  assert.match(pin(), /已固定/)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.equal(s.queuePrep, true)
  assert.equal(s.prepPage, 'orders')
  act(s, '固定合算', 1)
  assert.ok(!s.queuePrep)
})
