import { bets, startLedger } from '../../src/day.js'
import { room, command } from '../../src/coop.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, fresh, restore } from '../../src/shop.js'
import { alternatives, declinedNote, consider } from '../../src/suggestions.js'
import { menu, description } from '../../src/drinks.js'
import { prepDemand } from '../../src/prep-screen.js'
import { week } from '../../tools/sim/simulate-velvet.mjs'

function offer(n, key, steps = 1) {
  const s = fresh()
  s.book.locals = n
  for (const id of [
    '下架melon',
    '下架' + key,
    ...Array(steps).fill('推荐' + key),
    '接单开关',
  ])
    act(s, id, 0)
  tick(s, 27)
  return s
}
test('推荐后按接受的新配方备料、贴签和收款，原牌恢复不改变订单，回访记新口味', () => {
  const s = restore(JSON.parse(JSON.stringify(offer(0, 'melon'))))
  assert.equal(s.book.queue.length, 1)
  assert.equal(s.ledger.unlisted, 1)
  assert.equal(s.book.queue[0].admin, false)
  assert.equal(s.book.queue[0].suggestion.budget, 700)
  assert.equal(prepDemand(s).tea, 380)
  assert.equal(prepDemand(s).fruit, 0)
  act(s, '上架melon', 1)
  assert.ok(!s.book.suggest.melon)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  assert.equal(s.hands[0].label.drink, 'jasmine')
  Object.assign(s.hands[0], { tea: 380, lid: true, ice: true })
  act(s, '出餐', 0)
  assert.equal(s.ledger.suggestions['melon>jasmine'].sales, 400)
  assert.equal(s.ledger.flows.售茶, 400)
  assert.equal(s.book.people.小区保安.drink, 'jasmine')
})
test('预算不够和去冰冲突分开解释，不出签不影响口碑', () => {
  const s = offer(3, 'latte', 3)
  assert.equal(s.ledger.suggestions['latte>pink'].price, 1)
  assert.match(declinedNote(s), /10块/)
  const noIce = offer(4, 'boba', 2)
  assert.equal(noIce.ledger.suggestions['boba>pearlSnow'].price, 1)
  const ice = offer(7, 'latte', 2)
  assert.match(declinedNote(ice), /去冰/)
  assert.equal(ice.ledger.suggestions['latte>snow'].taste, 1)
  for (const shop of [s, noIce, ice]) {
    assert.equal(shop.printer.roll.length, 0)
    assert.equal(shop.book.trust, 0)
    tick(shop, 12)
    assert.equal(declinedNote(shop), '')
  }
})
test('候补不抢签，轮到才记改点，超时没喝过不变成新偏好', () => {
  const s = fresh()
  s.book.trust = 10
  for (const id of ['下架boba', '推荐boba', '接单开关']) act(s, id, 0)
  tick(s, 60)
  const log = s.ledger.suggestions['boba>latte']
  assert.equal(log.ordered, 0)
  assert.equal(s.book.waiting.drink, 'latte')
  s.hands[0] = { fruit: true, hits: 4, tea: 300, lid: true, ice: true }
  act(s, '选签1/1', 0)
  act(s, '出餐', 0)
  assert.equal(log.ordered, 1)
  assert.equal(s.book.queue.at(-1).start, 55)
  act(s, '接单开关', 1)
  tick(s, 120)
  assert.equal(log.sold, 0)
  assert.equal(log.sales, 0)
  const a = offer(0, 'melon')
  act(a, '接单开关', 0)
  tick(a, 110)
  assert.ok(!a.book.people?.小区保安)
})
test('红牌不跨奶类，不推荐未购设备或已下架款，连锁下架撤掉推荐', () => {
  for (const [from, list] of Object.entries(alternatives))
    for (const to of list) assert.equal(!!menu[from].milk, !!menu[to].milk)
  const s = fresh()
  for (const id of ['下架pink', '推荐pink']) act(s, id, 0)
  assert.equal(s.book.suggest.pink, 'sunset')
  act(s, '下架sunset', 1)
  assert.ok(!s.book.suggest.pink)
  act(s, '推荐pink', 1)
  assert.equal(s.book.suggest.pink, 'latte')
  act(s, '推荐pink', 1)
  assert.ok(!s.book.suggest.pink)
})
test('只卖两款时推荐西瓜雪线客人改点普通瓜奶，复购和现点单分账', () => {
  const s = week('both', 840, true)
  const sold = s.history.reduce(
    (n, d) => n + (d.suggestions?.['sunset>pink']?.sold ?? 0),
    0,
  )
  assert.ok(sold > 0)
  for (const d of s.history) {
    const row = d.suggestions?.['sunset>pink']
    if (row) assert.equal(row.sales, 1100 * row.sold)
    assert.equal(d.missed, 0)
  }
  assert.ok(s.history.some((d) => d.trash?.peels > 4))
})
test('想拍分层的小周拒绝普通瓜奶，当天不反复来问；其他路人可接受', () => {
  const s = offer(13, 'sunset')
  assert.match(declinedNote(s), /拍个分层/)
  assert.equal(s.ledger.passed.一中小周, true)
  assert.equal(s.ledger.suggestions['sunset>pink'].taste, 1)
  for (const k of Object.keys(menu))
    if (k !== 'pink' && k !== 'sunset') act(s, '下架' + k, 0)
  while (s.book.locals <= 29 && s.time < 800)
    tick(s, Math.max(0.001, s.book.next - s.time))
  const o = s.book.queue.find((o) => o.suggestion?.from === 'sunset')
  assert.ok(o)
  assert.notEqual(o.guest, '一中小周')
  assert.equal(o.sugar, 2)
  assert.equal(o.ice, true)
})
test('搭档不能拿杯点推荐，空手共用菜单，熟客等原款，团单与拼单不改配方', () => {
  const s = room()
  act(s, '下架melon', 0)
  s.positions[1].x = 0
  command(s, 1, { id: '取杯', h: 0 })
  assert.match(command(s, 1, { id: '推荐melon', h: 0 }), /空手/)
  command(s, 1, { id: '推荐melon', h: 1 })
  assert.equal(s.book.suggest.melon, 'jasmine')
  s.book.people = {
    小区保安: { drink: 'melon', ice: true, back: 1, streak: 2 },
  }
  act(s, '接单开关', 0)
  tick(s, 27)
  assert.equal(s.ledger.unlisted, 1)
  assert.equal(s.book.queue[0].drink, 'jasmine')
  assert.notEqual(s.book.queue[0].guest, '小区保安')
  assert.equal(s.book.people.小区保安.drink, 'melon')
  const group = offer(8, 'melon')
  assert.equal(group.ledger.unlisted, 5)
  assert.equal(group.book.queue.length, 0)
})

function discounted(steps) {
  const s = fresh()
  s.wins = bets.length
  s.ledger = startLedger(s)
  s.book.locals = 3
  for (const id of [
    '下架melon',
    '下架latte',
    '推荐latte',
    '推荐latte',
    '推荐latte',
    ...Array(steps).fill('让价latte>pink'),
    '接单开关',
  ])
    act(s, id, 0)
  tick(s, 27)
  return s
}
test('老秦只有十元，十一元不买，让一元成交，恢复菜单并读档后照报价入账', () => {
  for (const n of [0, 3]) {
    const s = discounted(n)
    assert.equal(s.book.queue.length, 0)
    assert.equal(s.ledger.suggestions['latte>pink'].price, 1)
  }
  for (const n of [1, 2]) {
    const original = discounted(n)
    const cents = 1100 - 100 * n
    assert.equal(original.book.queue[0].suggestion.discount, n * 100)
    act(original, '上架latte', 0)
    assert.equal(original.book.concessions.latte, undefined)
    const s = restore(JSON.parse(JSON.stringify(original)))
    act(s, '取杯', 0)
    act(s, '标签机', 0)
    Object.assign(s.hands[0], {
      tea: 150,
      lid: true,
      ice: true,
      milk: 130,
      sugar: 1,
      fruit: true,
      hits: 4,
      shakes: 4,
    })
    const before = s.money
    assert.match(act(s, '出餐', 0), new RegExp('这 ' + cents / 100 + ' 块'))
    assert.equal(Math.round((s.money - before) * 100), cents)
    const log = s.ledger.suggestions['latte>pink']
    assert.equal(log.sales, cents)
    assert.equal(log.discount, 100 * n)
    assert.equal(s.ledger.flows.售茶, cents)
    assert.equal(s.ledger.street.sales, cents)
    assert.equal(s.ledger.sales.西瓜鲜奶茶.cents, cents)
    assert.equal(menu.pink.price, 1100)
    assert.equal(s.book.people.跑团老秦.discount, undefined)
  }
})
test('搭档换了推荐，旧让价指令作废，下架目标或换日也撤掉让价', () => {
  const s = room()
  act(s, '下架latte', 0)
  act(s, '推荐latte', 0)
  s.partner.hands[0] = { tool: '抹布' }
  assert.match(command(s, 1, { id: '让价latte>boba', h: 0 }), /空手/)
  command(s, 1, { id: '让价latte>boba', h: 1 })
  assert.equal(s.book.concessions.latte, 100)
  act(s, '推荐latte', 0)
  assert.match(command(s, 1, { id: '让价latte>boba', h: 1 }), /推荐已变/)
  assert.equal(s.book.concessions.latte, undefined)
  act(s, '让价latte>snow', 0)
  act(s, '下架snow', 0)
  assert.equal(s.book.concessions.latte, undefined)
  act(s, '推荐latte', 0)
  act(s, '让价latte>boba', 0)
  assert.equal(s.book.concessions.latte, 100)
  s.phase = 'closed'
  act(s, '次日', 0)
  assert.equal(s.book.concessions, undefined)
  assert.equal(s.book.suggest.latte, 'boba')
})
test('下架后不另加糖能改珍珠奶茶，不能悄悄改成两泵糖的雪线', () => {
  const s = fresh()
  const request = { drink: 'latte', ice: true, sugar: 0 }
  act(s, '下架latte', 0)
  act(s, '推荐latte', 0)
  const choice = consider(s, '楼上会计', request)
  assert.equal(choice.drink, 'boba')
  assert.equal(choice.sugar, 0)
  assert.match(description(choice), /不另加糖/)
  act(s, '推荐latte', 0)
  assert.equal(consider(s, '楼上会计', request), undefined)
  assert.match(s.ledger.declined.text, /雪线.*糖浆/)
})

test('推荐双珠保留勺数与加价，共限不足不降成一勺，预算按定制款核对', () => {
  function offerDouble(limit) {
    const s = fresh()
    s.book.locals = 6
    s.book.pearlLimit = limit
    for (const id of ['下架melon', '下架boba', '上架pearlSnow', '推荐boba'])
      act(s, id, 0)
    assert.match(act(s, '推荐boba', 0), /双珠 ¥12/)
    const request = { drink: 'boba', extraPearls: true, sugar: 1, ice: true }
    assert.equal(consider(s, '小区保安', request), undefined)
    assert.match(act(s, '让价boba>pearlSnow', 1), /双珠 ¥11/)
    assert.equal(!!consider(s, '小区保安', request), limit === 2)
    act(s, '接单开关', 0)
    tick(s, 27)
    return s
  }
  const low = offerDouble(1)
  assert.equal(low.book.queue.length, 0)
  assert.equal(low.book.pearlLimit, 1)
  const ok = offerDouble(2)
  const order = ok.book.queue[0]
  assert.equal(order.extraPearls, true)
  assert.match(order.note, /双份珍珠雪线.*11块/)
  assert.equal(order.suggestion.discount, 100)
  assert.equal(ok.book.pearlLimit, 0)
})
