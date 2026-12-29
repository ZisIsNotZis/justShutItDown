import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, openingShop, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { closingGuide } from '../../src/closing-guide.js'
import { rackReport } from '../../src/rack.js'
import { nextShelf } from '../../src/melon-lots.js'
import { prepJob } from '../../src/staff-fruit.js'
function sleep(s) {
  const result = act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', result)
  act(s, '次日', 0)
}
function mixed() {
  const s = fresh()
  for (const h of [0, 1]) {
    act(s, '取瓜', h)
    act(s, '存瓜', h)
  }
  act(s, '订瓜', 0)
  sleep(s)
  act(s, '收货', 0)
  act(s, '取瓜', 0)
  return s
}
test('后架旧货优先，洗瓜中读档，退回前筐后先拿旧瓜，取用不重复扣款', () => {
  const s = mixed()
  assert.equal(nextShelf(s), '存瓜')
  const money = s.money
  act(s, '取瓜', 1)
  act(s, '存瓜', 0)
  act(s, '洗瓜', 0)
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(t, 2)
  act(t, '洗瓜', 0)
  act(t, '取瓜', 0)
  act(t, '存瓜', 1)
  for (const h of [0, 1]) act(t, '取瓜', h)
  assert.deepEqual(
    t.hands.map((x) => x.through),
    [4, 5],
  )
  assert.equal(t.money, money)
})
test('店员按期限选择前后架，过期隔离，送桶记损耗，临期仍可用', () => {
  const s = mixed()
  const w = { fruitPrep: true, dirty: [false, false] }
  const demand = () => {
    s.book.queue = [{ drink: 'melon', left: 1 }]
  }
  demand()
  assert.equal(prepJob(s, w)[1], '存瓜')
  s.book.queue = []
  sleep(s)
  sleep(s)
  assert.equal(rackReport(s).cells[2][2], '2 颗今到期')
  sleep(s)
  assert.deepEqual(rackReport(s).cells[2].slice(1), ['2 颗', '2 颗过期', true])
  demand()
  assert.equal(prepJob(s, w)[1], '取瓜')
  s.book.queue = []
  assert.equal(closingGuide(s)[0], '存瓜')
  act(s, '存瓜', 0)
  assert.match(act(s, '洗瓜', 0), /过期/)
  assert.match(act(s, '取瓜', 0), /过期/)
  assert.equal(closingGuide(s)[0], '厨余桶')
  act(s, '厨余桶', 0)
  assert.equal(s.ledger.wasteFruit, 5)
  assert.equal(s.clean.hands[0], true)
})
test('在途次晨到货，整箱退回保持原日，跨席入筐不刷新期限', () => {
  const s = room(mixed())
  const peer = (id) => command(s, 1, { id, h: 0 })
  s.money = 8
  act(s, '订瓜', 0)
  tick(s, 18)
  peer('收货')
  assert.equal(s.partner.hands[0].through, 5)
  peer('收货')
  sleep(s)
  assert.equal(s.supply.dockThrough, 5)
  act(s, '取瓜', 0)
  act(s, '取瓜', 1)
  peer('收货')
  peer('取瓜')
  assert.deepEqual(
    s.supply.stockLots.map((x) => x.through),
    [5, 5],
  )
})
test('首批寄售箱超过期限不可拆，退箱不重复记账，下一批重新计期', () => {
  const s = openingShop(4)
  for (let i = 0; i < 4; i++) sleep(s)
  const money = s.money
  assert.equal(rackReport(s).cells[5][2], '过期退箱')
  assert.match(act(s, '收货', 0), /过期退箱/)
  act(s, '收货', 0)
  assert.equal(s.ledger.wasteFruit, 10)
  assert.equal(s.money, money)
  assert.equal(s.supply.consigned, 0)
  s.money = 8
  act(s, '订瓜', 0)
  sleep(s)
  assert.equal(s.supply.dockThrough, s.day + 3)
})
test('旧存档缺少日期只按读档日补一次，取用时同日已付款的优先', () => {
  const s = fresh()
  s.day = 9
  delete s.supply.stockLots
  const t = restore(JSON.parse(JSON.stringify(s)))
  act(t, '取瓜', 0)
  act(t, '取瓜', 0)
  sleep(t)
  const u = restore(JSON.parse(JSON.stringify(t)))
  const cash = u.money
  act(u, '取瓜', 1)
  assert.equal(u.hands[1].through, 12)
  assert.equal(u.money, cash)
  act(u, '取瓜', 0)
  assert.equal(u.money, cash - 5)
})
