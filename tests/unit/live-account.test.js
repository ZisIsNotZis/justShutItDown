import { heatWater } from '../../src/simulate-prep.js'
import { betweenOrders } from '../../src/between-orders.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, fresh, restore } from '../../src/shop.js'
import { post, settle, rent } from '../../src/day.js'
import { liveAccount, showLiveAccount } from '../../src/live-account.js'
import { waterBill } from '../../src/boiler.js'
function show(s) {
  const lines = []
  const add = (a, b) => lines.push(a + ' ' + b)
  showLiveAccount(liveAccount(s), add, add)
  return lines.join('\n')
}
test('当班反复试算不扣钱，设备在账外，烧水按实际加热，日结只入账一次', () => {
  const s = fresh()
  s.ledger.heating = 11
  s.served = 1
  post(s, '售茶', 700)
  post(s, '设备', -1200)
  post(s, '杯材', -30)
  const before = JSON.stringify(s)
  const estimate = liveAccount(s)
  assert.ok(estimate.heat > 0)
  assert.equal(estimate.net, 670 - rent - waterBill(s))
  assert.match(show(s), /还差 2 杯/)
  assert.equal(JSON.stringify(s), before)
  assert.deepEqual(liveAccount(restore(JSON.parse(before))), estimate)
  settle(s)
  assert.equal(s.history[0].net, estimate.net)
  assert.equal(s.history[0].closing, estimate.cash - rent - estimate.heat)
})
test('首赌现金恰好为零还差一分，转正一分后奖金仍须打烊才发', () => {
  const s = fresh()
  post(s, '售茶', rent)
  s.served = 3
  assert.match(show(s), /再多 ¥0.01/)
  assert.equal(liveAccount(s).met, false)
  post(s, '纸板回收', 1)
  assert.equal(liveAccount(s).met, true)
  assert.match(show(s), /眼下够了/)
  assert.equal(s.wins, 0)
  settle(s)
  assert.equal(s.wins, 1)
  assert.equal(s.history[0].net, 1)
})
test('退杯会使下一场赌约失效，旧档不提前报喜', () => {
  const s = fresh()
  s.wins = 1
  s.served = 10
  assert.equal(liveAccount(s).met, true)
  s.ledger.errors++
  assert.equal(liveAccount(s).met, false)
  s.ledger.legacy = true
  assert.match(show(s), /旧档收支不全/)
})
test('试算和实际结账采用同一份团单、洒漏与取消判据', () => {
  for (const wins of [2, 3])
    for (const qty of [29, 30, 100])
      for (const spill of [0, 5])
        for (const missed of [0, 1]) {
          const s = fresh()
          s.wins = wins
          Object.assign(s.ledger, { contracts: qty, spilled: spill, missed })
          const expected =
            wins === 2 ? qty >= 30 && !spill : qty >= 100 && !missed
          const a = liveAccount(s)
          assert.equal(a.met, expected)
          if (wins === 2 && spill) assert.match(show(s), /已洒 5 ml/)
          if (wins === 3 && missed) assert.match(show(s), /取消 1 杯/)
          settle(s)
          assert.equal(s.history[0].won, expected)
        }
})

test('团单中的散客按接入档位记账，换档后跨存档交付或取消都只记一次', () => {
  const s = fresh()
  s.book.visits = 3
  act(s, '团交限2', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  const sell = (state, number) => {
    state.hands[0] = { tea: 300, fruit: true, hits: 4, ice: true, lid: true }
    act(state, '选签' + number, 0)
    const msg = act(state, '出餐', 0)
    assert.equal(state.hands[0], null, msg)
  }
  sell(s, '1/1')
  sell(s, '1/2')
  tick(s, 27)
  assert.equal(s.book.queue.find((o) => o.id === 2).paceAtEntry, 2)
  act(s, '团交限4', 0)
  tick(s, 26)
  act(s, '接单开关', 0)
  assert.match(show(s), /放行 1 杯 · 待交 1 杯/)
  assert.equal(s.ledger.pacing[4].away, 1)
  const load = () => restore(JSON.parse(JSON.stringify(s)))
  const sold = load()
  for (let i = 3; i <= 5; i++) sell(sold, '1/' + i)
  const estimate = liveAccount(sold)
  const before = estimate.net
  sell(sold, '2/1')
  assert.equal(estimate.pacing[2].sold, 0)
  assert.equal(liveAccount(sold).net, before + 700)
  assert.match(show(sold), /交 2 接一 · 散客售出 1 杯 ¥7.00/)
  assert.equal(sold.ledger.pacing[4].sold, 0)
  assert.equal(sold.ledger.flows.售茶, 4200)
  settle(sold)
  const row = sold.history[0].pacing[2]
  assert.equal(row.cents, 700)
  assert.equal(row.sold, 1)
  const lost = load()
  tick(lost, 150)
  assert.match(show(lost), /放行 1 杯 · 取消 1 杯/)
  assert.equal(lost.ledger.pacing[2].cents, 0)
  assert.equal(lost.ledger.pacing[4].cancelled, 0)
  assert.equal(lost.ledger.flows.售茶, 1400)
})

function afterOne() {
  const s = fresh()
  s.phase = 'service'
  s.served = 1
  s.tea = 2700
  s.teaDate = 300
  s.melon = 4
  s.fruitDates = [100, 100, 100, 100]
  post(s, '茶底', -300)
  post(s, '整瓜', -500)
  post(s, '杯材', -30)
  post(s, '售茶', 700)
  s.ledger.heating = 16
  return s
}
test('首杯试算只用当下台面，散买和包内杯按实际增量扣，净额必须严格转正', () => {
  const s = afterOne()
  const snap = structuredClone(s)
  assert.deepEqual(liveAccount(s).example, {
    cups: 2,
    tea: 600,
    fruit: 4,
    cost: 60,
    sales: 1400,
    after: 346,
  })
  assert.match(show(s), /假如再卖 2 杯西瓜茉莉/)
  assert.deepEqual(s, snap)
  post(s, '其他', -346)
  assert.equal(liveAccount(s).example.cups, 3)
  s.cupStock = 1
  assert.equal(liveAccount(s).example.after, 30)
  assert.equal(liveAccount(s).example.cost, 30)
  s.cupStock = 2
  assert.equal(liveAccount(s).example.after, 60)
})
test('缺料、到期、截单、下架、限售或已有待交单都不拿假设当作可售杯数', () => {
  for (const change of [
    (s) => (s.tea = 599),
    (s) => (s.teaDate = 0),
    (s) => (s.time = 100),
    (s) => (s.ice.bin = 1),
    (s) => (s.looseCups = { left: 1, eta: 5 }),
    (s) => (s.book.off = { melon: true }),
    (s) => (s.book.remaining = { melon: 1 }),
    (s) => s.book.queue.push({ qty: 1 }),
    (s) => (s.ledger.legacy = true),
    (s) => (s.wins = 1),
    (s) => (s.phase = 'closed'),
    (s) => {
      s.time = 2000
      s.teaDate = 3000
      s.fruitDates.fill(3000)
    },
  ]) {
    const s = afterOne()
    change(s)
    assert.equal(liveAccount(s).example, undefined, change.toString())
  }
})

test('首赌按整杯核对茶瓜冰杯和限售，补完按新支出重算', () => {
  const s = afterOne()
  s.tea = 599.8
  s.melon = 1
  s.fruitDates = [100]
  s.ice.bin = 1
  s.looseCups = { left: 1, eta: 5 }
  s.book.remaining = { melon: 1 }
  const snap = structuredClone(s)
  assert.deepEqual(liveAccount(s).shortfall.missing, [
    '菜单限售只余 1 杯',
    '主桶少 1 ml 茶',
    '少 1 份瓜',
    '冰盒少 1 份冰',
    '杯架少 1 只杯',
  ])
  assert.match(show(s), /Shift 点后场菜单/)
  assert.doesNotMatch(show(s), /净现金到/)
  assert.deepEqual(s, snap)
  post(s, '整瓜', -500)
  assert.equal(liveAccount(s).shortfall.cups, 3)
  assert.match(show(s), /主桶少 301 ml 茶/)
})
test('首赌洗空冰盒后不预支后场冰，实际提冰倒回才恢复试算', () => {
  const s = afterOne()
  act(s, '撤冰清洗', 0)
  assert.match(show(s), /冰盒少 2 份冰/)
  tick(s, 2)
  act(s, '四份冰', 0)
  assert.equal(s.hands[0].count, 4)
  assert.equal(liveAccount(s).example, undefined)
  act(s, '加冰', 0)
  assert.equal(liveAccount(s).example.cups, 2)
  assert.equal(liveAccount(s).shortfall, undefined)
})
test('保质期、售罄、下架和五杯仍亏各自解释，截单和在制订单不推演', () => {
  const s = afterOne()
  s.time = 300
  assert.match(show(s), /主桶茶到期.*切瓜到期/)
  s.book.remaining = { melon: 0 }
  assert.match(show(s), /今日售罄/)
  s.book.off = { melon: true }
  assert.match(show(s), /已下架/)
  s.book.off.melon = false
  delete s.book.remaining
  post(s, '其他', -4000)
  assert.match(show(s), /五杯西瓜茉莉/)
  s.book.queue.push({ qty: 1 })
  assert.equal(liveAccount(s).notice, undefined)
  s.book.queue = []
  s.time = 2000
  assert.equal(liveAccount(s).notice, undefined)
})
test('确实卖过纯茶后按台上原料试算，过期瓜不算缺料，补茶、限售和重新上架各自重算', () => {
  const s = afterOne()
  s.book.off = { melon: true }
  s.ledger.flows = { 售茶: 400, 茶底: -100, 杯材: -30 }
  s.ledger.sales = { 茉莉纯茶: { cups: 1, cents: 400 } }
  s.tea = 612
  s.fruitDates = [0]
  const before = structuredClone(s)
  assert.deepEqual(liveAccount(s).shortfall.missing, ['主桶少 148 ml 茶'])
  assert.match(betweenOrders({ ...s, book: { ...s.book, accepting: false } }, false)[1],
    /试算再卖 .*杯纯茶，主桶少 148 ml 茶/)
  assert.match(show(s), /茉莉纯茶 · 按原价试算/)
  assert.deepEqual(s, before)
  s.tea = 760
  assert.deepEqual(liveAccount(s).example, {
    cups: 2,
    tea: 760,
    fruit: null,
    cost: 60,
    sales: 800,
    after: 146, // 270 - 800 rent - 64 heating + 740 sales after cups
  })
  assert.match(show(s), /假如再卖 2 杯茉莉纯茶/)
  assert.doesNotMatch(show(s), /份瓜|台上瓜|西瓜茉莉/)
  s.book.remaining = { jasmine: 1 }
  assert.match(show(s), /菜单限售只余 1 杯/)
  s.book.remaining.jasmine = 0
  assert.match(show(s), /茉莉纯茶今日售罄/)
  act(s, '上架melon', 0)
  assert.match(show(s), /切瓜到期/)
})

test('旧档保留未分项弃珠，接档后只报实际下锅量，试算快照不追随清锅', () => {
  const old = fresh()
  delete old.ledger.pearlFlow
  old.ledger.wastePearls = 2
  const s = restore(JSON.parse(JSON.stringify(old)))
  heatWater(s, 2)
  act(s, '珍珠锅', 0)
  const before = liveAccount(s)
  act(s, '清锅', 0)
  assert.match(show(s), /有记录时段 · 珍珠下锅 \/ 交出 6 勺 \/ 0 勺/)
  assert.match(show(s), /中途清锅 6 勺/)
  assert.match(show(s), /未分项弃珠 2 勺/)
  assert.deepEqual(before.pearlLoss, {})
  assert.equal(before.wastePearls, 2)
})
