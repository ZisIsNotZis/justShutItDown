import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { heatWater, resetStations } from '../../src/simulate-prep.js'
import { tasks } from '../../src/hygiene.js'
function installed() {
  const s = fresh()
  assert.match(act(s, '备茶桶', 0), /还差/)
  s.money = 120
  act(s, '备茶桶', 0)
  heatWater(s)
  return s
}
function start(s) {
  act(s, '茶包', 0)
  act(s, '备茶桶', 0)
}
test('双桶争同一份水，缺水不吞包；自动提篮只管主桶，备桶泡苦计损', () => {
  const s = installed()
  act(s, '自动提篮', 0)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  start(s)
  assert.equal(s.hands[0].tool, '茶包')
  assert.equal(s.ledger.water, 3)
  tick(s, 6)
  act(s, '备茶桶', 0)
  assert.equal(s.ledger.water, 6)
  tick(s, 48)
  assert.equal(s.tea, 3000)
  assert.match(act(s, '备茶桶', 0), /泡苦/)
  assert.equal(s.reserve.tea, 0)
  assert.equal(s.ledger.wasteTea, 3000)
  assert.equal(s.ledger.flows.茶底, -600)
  assert.ok(tasks(s).includes('备桶取渣'))
})
test('双人同时放茶不复制，弃尾计量，首股入桶后大小阀互斥，刷新不续期', () => {
  const s = room(installed())
  s.tea = 300
  s.teaDate = 180
  start(s)
  tick(s, 9)
  command(s, 1, { id: '备茶桶', h: 0 })
  assert.match(act(s, '备茶下放', 0), /不足/)
  act(s, '取杯', 0)
  act(s, 1, 0)
  act(s, '茶阀', 0)
  tick(s, 1)
  assert.match(act(s, '备茶下放', 0), /先关/)
  act(s, '茶阀', 0)
  act(s, '大口阀', 0)
  command(s, 1, { id: '备茶下放', h: 0 })
  act(s, '备茶下放', 0)
  assert.equal(s.ledger.wasteTea, 220)
  tick(s, 1.2)
  const t = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(t.tea, 1200)
  assert.equal(t.reserve.tea, 1800)
  assert.match(act(t, '泡茶', 0), /下放中/)
  assert.match(act(t, '大口阀', 0), /已开/)
  assert.match(act(t, '茶阀', 0), /先关/)
  act(t, '大口阀', 0)
  assert.match(act(t, '茶阀', 0), /开阀/)
  assert.match(act(t, '大口阀', 0), /先关/)
  act(t, '茶阀', 0)
  tick(t, 2)
  assert.equal(t.tea, 3000)
  assert.equal(t.teaDate, 374)
  assert.equal(t.reserve.tea, 0)
  assert.equal(t.slots[1].tea, 80)
  assert.equal(t.ledger.flows.设备, -9200)
})
test('临期不下放，日结报废余量，跨日保留空桶', () => {
  const s = installed()
  start(s)
  tick(s, 8)
  act(s, '备茶桶', 0)
  tick(s, 358)
  assert.match(act(s, '备茶下放', 0), /临期/)
  act(s, '备桶取渣', 0)
  act(s, '倒掉', 0)
  resetStations(s)
  tick(s, 2)
  act(s, '打烊', 0)
  assert.equal(s.history[0].wasteTea, 3000)
  act(s, '次日', 0)
  assert.equal(s.reserve.tea, 0)
  assert.equal(s.reserve.leaves.spent, false)
})
test('一升备桶流量、期限与泡苦损失独立于主桶批量', () => {
  const s = installed()
  act(s, '小茶包', 0)
  act(s, '备茶桶', 0)
  tick(s, 8)
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(t, 40)
  act(t, '备茶桶', 0)
  assert.equal(t.ledger.wasteTea, 1000)
  act(s, '备茶桶', 0)
  act(s, '备茶下放', 0)
  tick(s, 0.4)
  assert.equal(s.tea, 400)
  assert.equal(s.reserve.tea, 600)
  const u = restore(JSON.parse(JSON.stringify(s)))
  tick(u, 0.6)
  assert.equal(u.tea, 1000)
  assert.equal(u.teaDate, 374)
  assert.equal(u.reserve.tea, 0)
})
test('高位备桶提篮器独立付费，联机抢装不重复扣款，收工仍要清渣', () => {
  const s = room(installed())
  const buy = (seat) => command(s, seat, { id: '备桶提篮器', h: 0 })
  assert.match(buy(0), /装好/)
  assert.match(buy(1), /已安装/)
  assert.equal(s.money, 20)
  assert.ok(!s.autoLift)
  start(s)
  tick(s, 49)
  assert.equal(s.reserve.tea, 3000)
  assert.ok(tasks(s).includes('备桶取渣'))
  act(s, '备桶取渣', 0)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  tick(s, 3)
  resetStations(s)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  act(s, '次日', 0)
  assert.equal(s.reserve.autoLift, true)
  assert.equal(s.reserve.tea, 0)
})
test('提篮与自补只用两个条件都成立后的时间，长步与短步一致', () => {
  for (const initial of [0, 160, 720]) {
    const s = installed()
    s.money = 80
    act(s, '备桶提篮器', 0)
    act(s, '空桶自补', 0)
    s.tea = initial
    s.teaDate = initial ? 350 : null
    start(s)
    if (initial) act(s, '茶阀', 0)
    const t = restore(structuredClone(s))
    tick(s, 9.5)
    for (let n = 0; n < 190; n++) tick(t, 0.05)
    for (const state of [s, t]) {
      assert.ok(
        Math.abs(state.tea - (initial === 720 ? 500 : 1500)) < 0.0001,
        JSON.stringify([initial, state.tea, state.reserve]),
      )
      assert.ok(Math.abs(state.tea + state.reserve.tea - 3000) < 0.0001)
      assert.equal(state.ledger.autoTea, 3000)
      assert.ok(Math.abs(state.teaDate - 374) < 1e-6)
    }
  }
})
test('浸泡中不能补装，过浸要弃茶，余额不足或手上有茶包都不扣款', () => {
  const s = installed()
  act(s, '茶包', 0)
  assert.match(act(s, '备桶提篮器', 0), /空手/)
  act(s, '备茶桶', 0)
  assert.match(act(s, '备桶提篮器', 0), /提起滤篮/)
  tick(s, 48)
  assert.match(act(s, '备茶桶', 0), /泡苦/)
  s.money = 35
  assert.match(act(s, '备桶提篮器', 0), /还差/)
  assert.equal(s.money, 35)
  assert.equal(s.ledger.wasteTea, 3000)
})

test('提篮读数按桶独立，跨日续计，翻看旧小票不随机器跳字', () => {
  let s = installed()
  s.money = 150
  for (const id of ['自动提篮', '备桶提篮器']) act(s, id, 0)
  for (let day = 1; day <= 2; day++) {
    heatWater(s)
    start(s)
    tick(s, 4)
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 4)
    tick(s, 1)
    assert.equal(s.reserve.liftMeter.cycles, day)
    assert.equal(s.ledger.baskets.reserve.automatic, 1)
    assert.equal(s.ledger.baskets.reserve.meter.paid, 3600)
    if (day === 2) {
      assert.equal(s.history[0].baskets.reserve.meter.cycles, 1)
      assert.equal(s.ledger.baskets.reserve.purchased, undefined)
      assert.equal(s.ledger.flows.设备, undefined)
    }
    for (const id of ['备桶取渣', '倒掉', '清洗站']) act(s, id, 0)
    tick(s, 3)
    resetStations(s)
    const msg = act(s, '打烊', 0)
    assert.equal(s.phase, 'closed', msg)
    assert.equal(s.liftMeter.cycles, 0)
    if (day === 1) assert.match(s.history[0].quote, /主桶提篮器/)
    act(s, '次日', 0)
  }
})
