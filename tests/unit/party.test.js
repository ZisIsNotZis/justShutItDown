import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { reservations } from '../../src/orders.js'
import { earnParty, readyBag, earnRun } from '../../tools/sim/simulate-party.mjs'
import { partyLines } from '../../src/drinks.js'
import { bayHint } from '../../src/packing.js'
import { prepareFive, resetStations } from '../../src/simulate-prep.js'
import { latteMorning, makeLatte } from '../../tools/sim/simulate-regular.mjs'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function open(s) {
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 3)
}
test('四天回访赢来跑团三袋，缺一款整单暂缓，次日恢复，交齐后保留个人偏好', () => {
  let s = reload(earnParty())
  assert.equal(s.day, 5)
  assert.match(s.book.reviews[0].reason, /十二杯/)
  assert.equal(reservations(s)[0].off, true)
  act(s, '上架jasmine', 0)
  open(s)
  assert.equal(s.book.queue.length, 0)
  act(s, '上架melon', 0)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  open(s)
  const [office, o] = s.book.queue
  assert.equal(o.qty, 12)
  assert.match(o.note, /#11/)
  assert.deepEqual(
    partyLines(o).map((x) => x.split('号 ')[1]),
    ['茉莉鲜奶茶 半糖正常冰', '茉莉纯茶 去冰', '西瓜茉莉 正常冰'],
  )
  assert.equal(s.printer.roll.length, 13)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], {
    fruit: true,
    hits: 4,
    tea: 300,
    lid: true,
    ice: true,
  })
  act(s, '出餐', 0)
  assert.equal(office.left, 0)
  readyBag(s, 0)
  act(s, '甲位', 0)
  assert.match(bayHint(s, '甲位'), /在路上/)
  readyBag(s, 1)
  act(s, '乙位', 1)
  tick(s, o.pickupAt + 2 - s.time)
  assert.equal(s.served, 1)
  tick(s, 1)
  assert.equal(o.left, 8)
  assert.equal(partyLines(o).length, 2)
  s = reload(s)
  readyBag(s, 0)
  act(s, '甲位', 0)
  tick(s, 6)
  assert.equal(s.served, 13)
  assert.equal(s.ledger.flows.售茶, 8700)
  assert.deepEqual(s.ledger.sales, {
    西瓜茉莉: { cups: 5, cents: 3500 },
    茉莉鲜奶茶: { cups: 4, cents: 3600 },
    茉莉纯茶: { cups: 4, cents: 1600 },
  })
  assert.equal(s.ledger.groups[o.id].bags, 3)
  assert.equal(s.book.people.跑团老秦.drink, 'latte')
  assert.equal(s.book.contracts, 0)
  assert.equal(s.book.visits, 1)
  assert.equal(s.book.queue.length, 0)
})
test('两拨人同时核单，超时只撤接龙尾数，小叶团单仍在', () => {
  const s = earnParty()
  act(s, '整包杯', 0)
  act(s, '取杯', 0)
  act(s, '上架melon', 0)
  act(s, '上架jasmine', 0)
  s.book.visits = 3
  s.book.contracts = 1
  open(s)
  const [party, office] = s.book.queue
  assert.equal(office.qty, 30)
  tick(s, 5)
  readyBag(s, 0)
  act(s, '甲位', 0)
  for (let i = 0; i < 8; i++) {
    act(s, '取杯', 0)
    act(s, '标签机', 0)
    act(s, i, 0)
  }
  readyBag(s, 1)
  tick(s, party.pickupAt - s.time)
  act(s, '乙位', 1)
  tick(s, 3)
  assert.equal(party.left, 8)
  assert.equal(office.left, 26)
  assert.equal(
    s.ledger.groups[office.id].last.at,
    s.ledger.groups[party.id].last.at,
  )
  tick(s, party.due - s.time)
  assert.equal(s.ledger.missed, 8)
  assert.equal(s.ledger.flows.售茶, 6400)
  assert.deepEqual(s.ledger.sales, {
    西瓜茉莉: { cups: 4, cents: 2800 },
    茉莉鲜奶茶: { cups: 4, cents: 3600 },
  })
  assert.equal(s.book.queue[0].id, office.id)
  assert.equal(s.book.people.跑团老秦.streak, 0)
})

function fifthDay(reserve, delay = 0, packet = '茶包') {
  const s = earnParty()
  const use = (id) => act(s, id, 0)
  use('上架melon')
  use('上架jasmine')
  use('订茶')
  if (reserve) use('备茶桶')
  latteMorning(s)
  prepareFive(s)
  open(s)
  tick(s, delay)
  let packed
  function tea(melon) {
    use('取杯')
    use('标签机')
    if (melon) {
      use('加瓜')
      for (let i = 0; i < 4; i++) use('暴锤')
    }
    use(1)
    use('茶阀')
    tick(s, melon ? 3.75 : 4.75)
    use('茶阀')
    use(1)
    if (melon) use('加冰')
    use('封杯')
  }
  tea(true)
  use('出餐')
  for (const [index, bay] of ['甲位', '乙位', '甲位'].entries()) {
    act(s, '打包袋', 1)
    for (let i = 0; i < 4; i++) {
      if (index === 2 && i === 0) use(3)
      else if (index === 0) makeLatte(s)
      else tea(index === 2)
      act(s, '袋内取放', 1)
      assert.equal(s.hands[0], null)
    }
    if (index === 2) packed = s.time
    if (s.bays[bay]) tick(s, s.book.queue[0].pickupAt + 3.001 - s.time)
    assert.match(act(s, bay, 1), /放稳/)
    if (index === 0) {
      for (const id of ['取茶渣', '倒掉', '清洗站', '收茶', '茶包']) use(id)
      if (reserve) {
        use(packet)
        use('备茶桶')
        assert.equal(s.reserve.brew, 8)
      }
    }
    if (index === 1) {
      assert.ok(Math.abs(s.tea - 300) < 0.001)
      if (reserve) use('备茶桶')
      tea(true)
      // Keep the first watermelon tea on a pad while replenishing tea.
      use(3)
      if (reserve) {
        use('备茶下放')
        tick(s, s.reserve.flow)
      } else {
        use(packet)
        use('泡茶')
        tick(s, 8)
        use('泡茶')
      }
      assert.equal(s.tea, packet === '小茶包' ? 1000 : 3000)
    }
  }
  tick(s, 10)
  assert.equal(s.served, 13)
  assert.equal(s.ledger.flows.售茶, 8700)
  const finish = Object.values(s.ledger.groups)[0].last.at
  if (reserve) {
    for (const id of ['备桶取渣', '倒掉', '清洗站']) use(id)
  }
  resetStations(s)
  assert.match(use('打烊'), /跑团老秦.*十二杯/)
  assert.equal(s.wins, 2)
  assert.equal(s.history[0].flows.赌约奖金, 2000)
  return {
    packed,
    finish,
    balance: s.money,
    waste: s.history[0].wasteTea,
    water: s.history[0].water,
  }
}
test('第五天实际补茶、切瓜、分三袋交齐十二杯，对照双桶是否提前收款', () => {
  const one = fifthDay(false),
    two = fifthDay(true)
  const slow = fifthDay(false, 15),
    fast = fifthDay(true, 15)
  assert.equal(one.packed - two.packed, 5)
  assert.equal(one.finish, two.finish)
  assert.equal(slow.finish - fast.finish, 5)
  assert.equal(Math.round((one.balance - two.balance) * 100), 6400)
  assert.equal(one.waste, two.waste)
})
test('第五天末三杯改投一升，单桶双桶都省两升热水和两元一角六分', () => {
  for (const reserve of [false, true]) {
    const full = fifthDay(reserve, 15),
      small = fifthDay(reserve, 15, '小茶包')
    assert.equal(small.waste, 100)
    assert.equal(full.waste, 2100)
    assert.equal(small.water, 4)
    assert.equal(full.water, 6)
    assert.equal(Math.round((small.balance - full.balance) * 100), 216)
    assert.equal(full.finish - small.finish, reserve ? 2 : 0)
  }
})
test('跑团第五天按两种糖冰做八杯奶茶，换一升小包补齐四杯纯茶', () => {
  const s = earnRun()
  const use = (id) => act(s, id, 0)
  assert.equal(reservations(s)[0].p.event, '晨跑集合')
  resetStations(s)
  assert.match(use('打烊'), /跑团老秦.*十二杯/)
  assert.equal(Math.round(s.history[0].wasteTea), 720)
})
