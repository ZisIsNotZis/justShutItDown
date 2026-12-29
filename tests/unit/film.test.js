import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { filmIntent, rollSize, filmSeconds, spareRolls, freeFilm } from '../../src/film.js'
import { feedStation } from '../../src/shaker.js'
import { cup } from '../../src/prep.js'
import { liveAccount, showLiveAccount } from '../../src/live-account.js'
import { tasks } from '../../src/hygiene.js'
import { guide } from '../../src/guide.js'
function shop() {
  const s = fresh()
  s.money = 220
  s.ledger.opening = 22000
  for (const id of ['摇茶机', '装压盖', '改装封膜']) act(s, id, 0)
  return s
}
function tea(n = 1, hot = false) {
  return {
    ...cup(),
    tea: 380,
    until: 220,
    label: {
      id: 1,
      n,
      qty: 30,
      drink: hot ? 'warm' : 'jasmine',
      sugar: 0,
      ice: false,
    },
    ...(hot ? { coolAt: 80 } : {}),
  }
}
const take = (s) => act(s, '压盖开关', 1)
test('整卷购入只扣一次，脏手拒取、退卷跨档，台上有盖不能混装', () => {
  let s = shop()
  assert.equal(s.money, 52)
  act(s, '改装封膜', 0)
  s.clean.hands[1] = true
  assert.match(take(s), /洗净/)
  s.clean.hands[1] = false
  take(s)
  assert.equal(s.money, 50)
  assert.ok(tasks(s).includes('卷膜归架'))
  assert.equal(guide(s)[0], '左盖仓')
  take(s)
  s = restore(JSON.parse(JSON.stringify(s)))
  take(s)
  act(s, '封杯', 0)
  act(s, '左盖仓', 0)
  assert.match(act(s, '左盖仓', 1), /用空/)
  act(s, '右盖仓', 1)
  assert.equal(s.shaker.feed[12], rollSize)
  assert.ok(!tasks(s).includes('卷膜归架'))
  assert.equal(s.money, 50)
  assert.equal(s.ledger.filmRolls, 1)
  assert.match(liveAccount(s).film, /购 1 卷/)
})
test('封膜时读档、暂停、跨帧松夹和撕膜，原料期限不变', () => {
  let s = shop()
  take(s)
  act(s, '左盖仓', 1)
  s.hands[0] = tea()
  act(s, 11, 0)
  act(s, '压盖开关', 0)
  tick(s, 0.4)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.ok(!s.slots[11].lid)
  assert.equal(liveAccount(s).packaging.film.expense, 0)
  assert.match(act(s, 11, 0), /夹具/)
  tick(s, filmSeconds - 0.4)
  assert.ok(s.slots[11].film)
  assert.equal(s.shaker.feed[11], 24)
  assert.equal(s.ledger.filmCups, 1)
  assert.equal(liveAccount(s).packaging.film.expense, 8)
  act(s, 11, 0)
  assert.match(act(s, '揭盖', 0), /撕/)
  assert.ok(!s.hands[0].film && !s.hands[0].lid)
  assert.equal(s.hands[0].until, 220)
  act(s, '封杯', 0)
  assert.ok(s.hands[0].lid && !s.hands[0].film)
  assert.equal(s.money, 49.95)
})
test('卷膜只接冷杯，热杯改送盖仓，最后一张走完才可换回扣盖', () => {
  const s = shop()
  take(s)
  act(s, '左盖仓', 1)
  act(s, '封杯', 0)
  act(s, '右盖仓', 0)
  s.hands[0] = tea(1, true)
  assert.equal(feedStation(s, s.hands[0]), 12)
  assert.match(act(s, 11, 0), /热饮/)
  assert.equal(s.shaker.feed[11], 25)
  act(s, 11, 0)
  act(s, 12, 0)
  for (let i = 1; i <= rollSize; i++) {
    s.hands[0] = tea(i)
    act(s, 11, 0)
    tick(s, 1)
    act(s, 11, 0)
    assert.ok(s.hands[0]?.film)
  }
  assert.equal(s.shaker.feed.film.used, 25)
  s.hands[0] = tea(26)
  act(s, 11, 0)
  assert.ok(!s.shaker.jobs[11])
  act(s, '封杯', 0)
  act(s, '左盖仓', 0)
  tick(s, 1)
  assert.equal(s.shaker.feed[11], 4)
  assert.ok(!s.slots[11].film && s.slots[11].lid)
})
test('两席共用整卷架，延迟归架不误买，不能隔空上卷', () => {
  const s = room(shop())
  s.positions[0].x = s.positions[1].x = 1.8
  const id = '压盖开关'
  const buy = { id, h: 1, filmAction: filmIntent(s, id, 1) }
  command(s, 0, buy)
  assert.match(command(s, 1, buy), /还有一卷/)
  const back = { id, h: 1, filmAction: filmIntent(s, id, 1) }
  command(s, 0, back)
  assert.match(command(s, 0, back), /有变/)
  assert.match(command(s, 1, buy), /有变/)
  command(s, 1, { id, h: 1, filmAction: 'take' })
  s.positions[1].x = -2
  assert.match(
    command(s, 1, { id: '左盖仓', h: 1, filmAction: 'mount' }),
    /太远/,
  )
  s.positions[1].x = 1.8
  command(s, 1, { id: '左盖仓', h: 1, filmAction: 'mount' })
  assert.equal(s.shaker.feed[11], 25)
  assert.equal(s.money, 50)
})
import { settle } from '../../src/day.js'
test('收班结转已装余膜和架上整卷，次日不重购', () => {
  let s = shop()
  take(s)
  act(s, '左盖仓', 1)
  s.hands[0] = tea()
  act(s, 11, 0)
  tick(s, 1)
  act(s, 11, 0)
  s.hands[0] = null
  take(s)
  take(s)
  settle(s)
  assert.equal(s.history[0].filmRolls, 2)
  assert.equal(s.history[0].filmCups, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  const cash = s.money
  take(s)
  act(s, '右盖仓', 1)
  assert.equal(s.money, cash)
  assert.equal(s.shaker.feed[11], 24)
  assert.equal(s.shaker.feed[12], 25)
  assert.ok(!s.ledger.filmRolls && !s.ledger.filmCups)
})
test('混仓遇到两杯热茶，连单提示只往右边放', () => {
  const s = shop()
  take(s)
  act(s, '左盖仓', 1)
  act(s, '封杯', 0)
  act(s, '右盖仓', 0)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  s.hands = [tea(1, true), tea(2, true)]
  for (const c of s.hands) c.label.qty = 2
  Object.assign(s.book.queue[0], s.hands[0].label, { left: 2 })
  s.printer.roll = []
  const hint = guide(s, undefined, undefined, true)
  assert.equal(hint[0], 12, hint[1])
})

function relief(startOnly = false) {
  const s = shop()
  take(s)
  act(s, '左盖仓', 1)
  s.shaker.feed[11] = 0
  s.shaker.feed.film.used = 25
  take(s)
  take(s)
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  act(s, '请店员', 0)
  if (startOnly) return s
  for (let i = 0; i < 80 && !s.staff.hands[1]; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[1]?.tool, '卷膜', s.staff.task)
  return s
}
test('玩家已取卷时阿满不重复取第二卷，归架后恢复补仓', () => {
  const s = relief(true)
  act(s, '另买卷膜', 1)
  assert.equal(s.hands[1]?.tool, '卷膜')
  tick(s, 6)
  assert.equal(s.shaker.feed[11], 0)
  assert.equal(s.shaker.feed.film.spare, true)
  take(s)
  tick(s, 6)
  assert.equal(s.shaker.feed[11], 25, s.staff.task)
  assert.equal(s.shaker.feed.film.spare, true)
})
test('阿满接手用空的膜仓，换卷中读档不再收费，装完继续收尾', () => {
  let s = relief()
  const balance = s.money
  assert.match(take(s), /阿满/)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 3)
  assert.equal(s.shaker.feed[11], 25, s.staff.task)
  assert.equal(s.staff.filmLoads, 1)
  assert.equal(s.money, balance)
  assert.equal(s.ledger.filmRolls, 2)
})
test('阿满拿卷后玩家改用盖、暂停派工或订单取消，整卷退架', () => {
  for (const mode of ['盖', '暂停', '取消']) {
    const s = relief()
    if (mode === '盖') {
      act(s, '封杯', 0)
      act(s, '左盖仓', 0)
    } else if (mode === '暂停') act(s, '请店员', 0)
    else s.book.queue = []
    tick(s, 3)
    assert.ok(s.shaker.feed.film.spare, s.staff.task)
    assert.ok(!s.staff.hands[1])
    assert.equal(s.shaker.feed[11], mode === '盖' ? 5 : 0)
  }
})
test('没有冷单、没有备用卷或派左排，阿满不装膜、不代购', () => {
  for (const mode of ['热茶', '不续卷', '左排', '暂停压盖', '从没装过膜']) {
    const s = relief(true)
    if (mode === '热茶') s.book.queue[0].drink = 'warm'
    if (mode === '不续卷') take(s)
    if (mode === '左排') act(s, '接杯区域', 0)
    if (mode === '暂停压盖') act(s, '压盖开关', 0)
    if (mode === '从没装过膜') delete s.shaker.feed.film[11]
    const balance = s.money
    tick(s, 8)
    assert.equal(s.money, balance, mode)
    assert.equal(s.shaker.feed[11], 0, mode)
    assert.equal(s.shaker.feed.film.spare, mode !== '不续卷', mode)
    assert.ok(!s.staff.hands[1])
  }
})

test('架上四卷与手持卷按张结转，旧架一卷兼容，归架不能挤掉别人的卷', () => {
  let s = shop()
  for (let count = 1; count <= 4; count++) {
    act(s, '另买卷膜', 1)
    assert.equal(freeFilm(s), 25 * count)
    take(s)
    assert.equal(spareRolls(s.shaker.feed.film), count)
    assert.equal(freeFilm(s), 25 * count)
  }
  assert.match(act(s, '另买卷膜', 1), /已满/)
  assert.equal(s.money, 44)
  settle(s)
  assert.equal(s.history[0].packaging.film.value, 800)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s,'次日',0)
  const cash = s.money
  for (const [i,id] of ['左盖仓','右盖仓'].entries()) {
    act(s, '卷膜架', i)
    act(s, id, i)
  }
  assert.equal(s.money, cash)
  assert.equal(spareRolls(s.shaker.feed.film), 2)
  assert.equal(liveAccount(s).packaging.film.left, 100)
  assert.equal(spareRolls({spare:true}), 1)
})

test('双席抢购和取卷各生效一次，空架不会变成购买', () => {
  const s = room(shop())
  s.positions[0].x = s.positions[1].x = 1.8
  const intent = id => ({ id, h: 1, filmAction: filmIntent(s, id, 1) })
  const buy = intent('另买卷膜')
  command(s, 0, buy)
  command(s, 0, intent('压盖开关'))
  assert.match(command(s, 1, buy), /有变/)
  const pickup = intent('卷膜架')
  command(s, 0, pickup)
  assert.equal(s.hands[1]?.count, 25)
  assert.match(command(s, 1, pickup), /有变/)
  assert.equal(s.partner.hands[1], null)
  assert.match(act(s, '卷膜架', 0), /没卷/)
  assert.equal(s.money, 50)
})

test('冷饮余单按未封杯、未占用膜整卷算，压头夹住到松夹不重扣，基础手扣试算不变', () => {
  const s = shop()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  Object.assign(o, {qty: 29, left: 28, items: Array.from({length:29},()=>({drink:'jasmine'}))})
  o.items[1].done = true
  o.items[2].drink = 'warm'
  s.slots[2] = {...tea(4),lid:true}
  s.prepPage = true
  const quote = () => liveAccount(s).supplies.film
  assert.deepEqual(quote(), {need:26, stock:0, rolls:2, cents:400})
  const base = liveAccount(s).supplies.cost
  take(s)
  assert.deepEqual(quote(), {need:26, stock:25, rolls:1, cents:200})
  assert.equal(liveAccount(s).supplies.cost, base)
  act(s,'左盖仓',1)
  s.hands[0] = tea(1)
  act(s,11,0)
  assert.ok(s.shaker.jobs[11]?.film)
  assert.deepEqual(quote(), {need:25, stock:24, rolls:1, cents:200})
  tick(s,1)
  assert.deepEqual(quote(), {need:25, stock:24, rolls:1, cents:200})
  const rows=[]
  showLiveAccount(liveAccount(s),()=>{},(k,v)=>rows.push(k+v))
  assert.match(rows.join(' '), /待封冷饮 25 杯 · 未占用膜 24 张再买 1 卷 ¥2.00/)
  assert.equal(s.ledger.filmRolls,1)
})
