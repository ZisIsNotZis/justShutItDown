import { guide } from '../../src/guide.js'
import { milkHint } from '../../src/milk-stock.js'
import { week } from '../../src/week.js'
import { checkoutHint, closingGuide } from '../../src/closing-guide.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, operate, tick, fresh, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function next(s) {
  const day = s.day
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, day + 1)
}
test('寄售三盒逐次扣款，开封超时计损，空柜不能无限续奶', () => {
  const s = fresh()
  for (let i = 1; i <= 3; i++) {
    act(s, '鲜奶', 0)
    act(s, '鲜奶', 0)
    assert.equal(s.money, 30 - i * 6)
    assert.equal(s.dairy.shelf.length, 3 - i)
    assert.equal(s.ledger.wasteMilk, (i - 1) * 780)
    tick(s, 421)
  }
  assert.match(act(s, '鲜奶', 0), /订奶/)
  assert.ok(s.kitchen.milkUntil <= s.time)
  assert.equal(s.money, 12)
})
test('双人同订只扣一次，满柜能退，合伙人手上的货跨读档仍占批次', () => {
  let s = room()
  const peer = (id) => command(s, 1, { id, h: 0 })
  peer('订奶')
  tick(s, 14)
  s = room(reload(s))
  act(s, '订奶', 0)
  tick(s, 9)
  assert.equal(s.dairy.dock.length, 0)
  tick(s, 1)
  s.clean.hands[0] = true
  assert.match(act(s, '收奶', 0), /洗手/)
  s.clean.hands[0] = false
  peer('收奶')
  act(s, '收奶', 0)
  assert.match(act(s, '奶架', 0), /满了/)
  s = room(reload(s))
  assert.match(act(s, '打烊', 1), /奶盒入柜/)
  act(s, '订奶', 1)
  assert.equal(s.money, 20)
  assert.equal(s.dairy.eta, null)
  peer('收奶')
  act(s, '收奶', 0)
  assert.equal(s.dairy.dock.length, 2)
  assert.equal(s.dairy.shelf.length, 3)
})
test('隔夜到货按先到期先开，过期寄售撤回，开预付奶不再扣钱', () => {
  const s = fresh()
  act(s, '鲜奶', 0)
  act(s, '订奶', 0)
  next(s)
  assert.equal(s.dairy.dock[0].through, 4)
  act(s, '收奶', 0)
  act(s, '奶架', 0)
  assert.deepEqual(
    s.dairy.shelf.map((c) => c.through),
    [3, 3, 4],
  )
  next(s)
  next(s)
  assert.match(act(s, '鲜奶', 0), /撤货/)
  const cash = s.money
  assert.match(act(s, '奶架', 0), /寄售退回 2/)
  act(s, '鲜奶', 0)
  assert.equal(s.money, cash)
  assert.equal(s.kitchen.milk, 780)
  assert.equal(s.ledger.wasteMilk, 0)
  next(s)
  assert.match(act(s, '收奶', 0), /撤下/)
  assert.equal(s.ledger.wasteMilk, 780)
  assert.equal(s.hands[0], null)
  assert.match(act(s, '订奶', 0), /赊两盒/)
  assert.equal(s.dairy.eta, null)
})
test('钱不够时只允许断货赊购，收货前不能再赊', () => {
  const s = fresh()
  s.money = 0
  assert.match(act(s, '订奶', 0), /还差/)
  act(s, '奶架', 0)
  assert.equal(s.money, 0)
  s.dairy.shelf = []
  assert.match(act(s, '奶架', 0), /赊购/)
  act(s, '奶架', 1)
  assert.equal(s.money, -14)
  tick(s, 24)
  act(s, '奶架', 0)
  assert.equal(s.dairy.dock.length, 2)
  assert.equal(s.money, -14)
})
import { exposureLeft } from '../../src/milk-stock.js'
test('同批两盒分开计时，回柜暂停，搭档换手和重载不清除离柜记录', () => {
  let s = room()
  act(s, '订奶', 0)
  tick(s, 24)
  act(s, '收奶', 0)
  tick(s, 60)
  act(s, '收奶', 0)
  tick(s, 120)
  s = room(reload(s))
  const peer = (id) => command(s, 1, { id, h: 1 })
  peer('收奶')
  tick(s, 29)
  act(s, '收奶', 0)
  tick(s, 1)
  assert.equal(exposureLeft(s.hands[0]), 89)
  assert.equal(exposureLeft(s.partner.hands[1]), 0)
  assert.match(peer('奶架'), /离柜超时/)
  assert.match(peer('收奶'), /倒掉/)
  assert.match(peer('倒掉'), /780/)
  assert.equal(s.partner.dirty[1], true)
  assert.equal(s.ledger.wasteMilk, 780)
  assert.equal(s.dairy.dock.length, 0)
  tick(s, 89)
  assert.equal(closingGuide(s)[0], '倒掉')
  assert.match(act(s, '打烊', 1), /离柜超时/)
  act(s, '倒掉', 0)
  assert.equal(s.ledger.wasteMilk, 1560)
})
test('同期限同离柜时间先用已付货，旧档转换、双席同时开盒只扣一份库存', () => {
  let s = room()
  s.dairy.shelf = [{ through: 3, consigned: true }, { through: 3 }]
  s = room(reload(s))
  for (const seat of [1, 0]) command(s, seat, { id: '鲜奶', h: 0 })
  assert.equal(s.money, 30)
  assert.deepEqual(s.ledger.milkLots, { paid: 1 })
  assert.deepEqual(s.dairy.shelf, [{ through: 3, consigned: true }])
  tick(s, 421)
  act(s, '鲜奶', 0)
  assert.equal(s.money, 24)
  assert.deepEqual(s.ledger.milkLots, { paid: 1, consigned: 1 })
})
test('轮转优先最早到期，再取累计离柜更久的一盒，付款状态只在同条件下打破平局', () => {
  const s = fresh()
  s.dairy.shelf = [
    { through: 3, exposed: 80 },
    { through: 2, exposed: 20 },
    { through: 2, consigned: true, exposed: 30 },
  ]
  const r = reload(s)
  act(r, '鲜奶', 0)
  assert.equal(r.money, 24)
  assert.deepEqual(
    r.dairy.shelf.map((p) => p.exposed),
    [20, 80],
  )
})
test('两柜跨日，撤货当天才计弃奶，过期寄售只记退回，读档不重记', () => {
  let s = fresh()
  s.dairy.shelf = [
    { through: 1, consigned: true },
    { through: 1 },
    { through: 2 },
  ]
  s.dairy.dock = [{ through: 1 }]
  assert.match(checkoutHint(s), /奶架2盒、收奶柜1盒/)
  next(s)
  assert.deepEqual(s.history[0].milkLots, {})
  assert.equal(s.history[0].wasteMilk || 0, 0)
  const cash = s.money
  act(s, '奶架', 0)
  s = reload(s)
  act(s, '奶架', 0)
  act(s, '收奶', 0)
  act(s, '收奶', 0)
  assert.equal(s.money, cash)
  assert.equal(s.ledger.wasteMilk, 1560)
  assert.deepEqual(s.ledger.milkLots, { expired: 2, returned: 1 })
  assert.deepEqual(s.ledger.milkLoss, { expired: 1560 })
  assert.deepEqual(s.dairy.shelf, [{ through: 2 }])
  next(s)
  assert.deepEqual(s.history[0].milkLots, { expired: 2, returned: 1 })
  assert.deepEqual(s.ledger.milkLots, {})
})
test('七日明细按实际开盒合计，旧档中途接手不拿残缺数据推断整段用量', () => {
  let s = fresh()
  act(s, '鲜奶', 0)
  next(s)
  act(s, '鲜奶', 0)
  next(s)
  assert.deepEqual(week(s.history).current.milkLots, { consigned: 2 })
  delete s.ledger.milkLots
  s = reload(s)
  act(s, '鲜奶', 0)
  next(s)
  assert.deepEqual(s.history[0].milkLots, { partial: true, consigned: 1 })
  assert.equal(week(s.history).current.milkLots, undefined)
  delete s.history[0].milkLots
  assert.equal(week(s.history).current.milkLots, undefined)
})
test('半程离柜后开盒，直出继承开盒截止，定量壶不重置离柜时间，换盒不改旧壶', () => {
  let s = fresh()
  s.dairy.shelf = [{ through: 3, exposed: 45 }, { through: 3 }]
  act(s, '鲜奶', 0)
  assert.equal(s.kitchen.milkUntil, 210)
  act(s, '取杯', 0)
  operate(s, '鲜奶', 0)
  tick(s, 1)
  assert.equal(s.hands[0].until, 210)
  act(s, '定量奶壶', 1)
  act(s, '鲜奶', 1)
  assert.equal(s.hands[1].until, 46)
  tick(s, 20)
  s = reload(s)
  act(s, '鲜奶', 1)
  assert.equal(s.hands[1].until, 46)
  act(s, 3, 0)
  act(s, '取杯', 0)
  act(s, 4, 0)
  act(s, 4, 1)
  assert.equal(s.slots[4].until, 46)
  tick(s, 190)
  act(s, '鲜奶', 0)
  assert.equal(s.kitchen.milkUntil, s.time + 420)
  assert.equal(s.hands[1].until, 46)
  assert.equal(s.ledger.wasteMilk, 390)
})
test('撤余奶受出口、位置和剩余时间约束，交接中途保存不重复扣料', () => {
  let s = room()
  s.positions[0] = { x: 0.65, z: 1.9, yaw: Math.PI }
  s.positions[1] = { x: -3, z: 1.54, yaw: 0 }
  const drain = () => command(s, 0, { id: '撤余奶', h: 1 })
  act(s, '鲜奶', 0)
  drain()
  assert.equal(s.kitchen.milk, 780)
  tick(s, 405)
  command(s, 1, { id: '撤余奶', h: 0 })
  assert.equal(s.kitchen.milk, 780)
  act(s, '取杯', 0)
  operate(s, '鲜奶', 0)
  assert.match(drain(), /出口/)
  s = room(reload(s))
  tick(s, 1)
  drain()
  drain()
  assert.equal(s.kitchen.milk, 0)
  assert.equal(s.ledger.milkLots.drainedMl, 650)
  assert.equal(s.ledger.milkLoss.drained, 650)
  assert.equal(s.ledger.wasteMilk, 650)
  assert.equal(s.hands[0].milk, 130)
  assert.equal(s.hands[0].until, 420)
  act(s, '鲜奶', 1)
  drain()
  assert.equal(s.kitchen.milk, 780)
})

test('两手先救余期短的奶，超时盒不抢先，满架和收尾都能退回', () => {
  for (const [left, right, h] of [
    [25, 85, 1],
    [85, 25, 0],
    [90, 85, 1],
    [85, 90, 0],
    [50, 50, 0],
  ]) {
    let s = fresh()
    act(s, '订奶', 0)
    tick(s, 25)
    act(s, '收奶', 0)
    act(s, '收奶', 1)
    s.hands[0].exposed = left
    s.hands[1].exposed = right
    s = reload(s)
    const key = h ? '右键' : '左键'
    for (const fn of [guide, closingGuide]) {
      assert.equal(fn(s)[0], '收奶')
      assert.ok(fn(s)[1].startsWith(key))
    }
    assert.ok(milkHint(s, '奶架').startsWith(key[0] + '手'))
    s.dairy.shelf.pop()
    assert.equal(guide(s)[0], '奶架')
    act(s, '奶架', h)
    assert.ok(s.dairy.shelf.some((c) => c.exposed === [left, right][h]))
    if (left === 90 || right === 90) {
      assert.equal(guide(s)[0], '倒掉')
      assert.equal(closingGuide(s)[0], '倒掉')
    }
  }
})
