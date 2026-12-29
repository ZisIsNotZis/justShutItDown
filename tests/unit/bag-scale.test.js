import { handoffs } from '../../src/handoff.js'
import { reconcileTickets } from '../../src/order-finder.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { guide } from '../../src/guide.js'
import { schedule } from '../../src/pickup.js'
import { weightHold } from '../../src/bag-scale.js'
import { bayHint, signPocket, handPick } from '../../src/packing.js'
import { meetingBags } from '../../tools/scale-bag.mjs'

function rider(tea = [330, 380], auto = false) {
  const s = room()
  s.money = 100
  s.tea = 1500
  s.teaDate = 210
  act(s, '取餐复秤', 0)
  s.book.locals = 10
  for (const id of ['下架melon', '接单开关']) act(s, id, 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  for (const id of auto ? ['撑袋架', '整摞袋', '撑袋架'] : ['打包袋', '乙位'])
    act(s, id, 0)
  for (const ml of tea) {
    for (const id of ['取杯', '标签机']) act(s, id, 1)
    Object.assign(s.hands[1], { tea: ml, lid: true, until: 210 })
    act(s, '乙位', 1)
  }
  act(s, '乙位吸管', 0)
  act(s, '乙位吸管', 0)
  return s
}

test('五杯部门会，第四杯漏冰只需单抽换盖，其他三杯不动，照原签结算', () => {
  let s = meetingBags()
  act(s, '取餐复秤', 0)
  act(s, '甲位', 1)
  tick(s, 5)
  assert.equal(s.served, 0)
  assert.match(guide(s)[1], /4号 轻60g/)
  assert.equal(s.ledger.weighing.count, 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(schedule(s).length, 0)
  assert.match(reconcileTickets(s,s.book.queue[0].id),/甲位待复核 4 号/)
  assert.match(bayHint(s, '甲位'), /400\/460g/)
  act(s, '抽甲位3', 0)
  assert.match(guide(s)[1], /揭盖/)
  for (const id of ['揭盖', '加冰', '封杯', '甲位']) act(s, id, 0)
  assert.deepEqual(
    s.bays.甲位.cups.map((c) => c.label.n),
    [1, 2, 3, 4],
  )
  tick(s, 3)
  assert.equal(s.served, 4)
  for (const id of ['打包袋', '甲位', 12, '甲位']) act(s, id, 0)
  tick(s, 3)
  assert.equal(s.ledger.flows.售茶, 3500)
  assert.equal(s.ledger.errors, 0)
  assert.deepEqual(s.ledger.weighing, { count: 3, held: 1 })
})

test('骑手两杯都超差，修好一杯另一杯还在，撑袋首杯也秤，补回时重新核单', () => {
  for (const auto of [false, true]) {
    const s = rider([330, 340], auto)
    tick(s, 47)
    assert.equal(s.served, 0)
    assert.equal(weightHold(s.bays.乙位).n, 1)
    for (let i = 0; i < 2; i++) {
      assert.equal(schedule(s).length, 0)
      act(s, '抽乙位' + i, 1)
      assert.equal(s.hands[1].label.n, i + 1)
      act(s, '揭盖', 1)
      act(s, 1, 1)
      act(s, '茶阀', 1)
      tick(s, (50 - 10 * i) / 80)
      if (s.open) act(s, '茶阀', 1)
      act(s, 1, 1)
      act(s, '封杯', 1)
      act(s, '乙位', 1)
      if (!i) assert.equal(weightHold(s.bays.乙位).n, 2)
    }
    act(s, '乙位封袋', 1)
    assert.equal(schedule(s)[0].at, s.time + 3)
    tick(s, 3.01)
    assert.equal(s.served, 2)
    assert.equal(s.ledger.errors, 0)
    assert.deepEqual(s.ledger.weighing, { count: 4, held: 2 })
  }
})

test('读数只反映总量。错料等重仍会被退，容差边界放行', () => {
  const s = meetingBags()
  act(s, '取餐复秤', 0)
  s.hands[1].tea += 60
  act(s, '甲位', 1)
  assert.equal(weightHold(s.bays.甲位), undefined)
  tick(s, 4)
  assert.equal(s.ledger.errors, 1)
  assert.equal(s.served, 0)
  const t = rider([355, 405])
  act(t, '乙位封袋', 1)
  tick(t, 46)
  assert.equal(t.served, 2)
})

test('提袋换位和读档保留橙盖，不补算其他杯。手提抽杯只解除对应报警', () => {
  let s = rider()
  act(s, '乙位', 0)
  assert.deepEqual(s.hands[0].readings.map(r => r.n), [1])
  assert.equal(handPick(s, s.hands[0]).kind, 'scale')
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '甲位', 0)
  act(s, '甲位封袋', 0)
  assert.equal(schedule(s).length, 0)
  assert.equal(signPocket(s, '甲位').action, '抽甲位0')
  assert.match(bayHint(s, '甲位', 2), /1号 轻50g.*改瞄/)
  tick(s, 46)
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.ledger.weighing.count, 2)
  act(s, '甲位', 0)
  act(s, '袋内取放', 0)
  assert.equal(s.hands[1].label.n, 1)
  assert.equal(weightHold(s.hands[0]), undefined)
  assert.equal(s.hands[0].cups[0].label.n, 2)
  const both = rider([330, 340])
  assert.match(bayHint(both, '乙位', 2), /2号 轻40g/)
  assert.doesNotMatch(bayHint(both, '乙位', 2), /改瞄/)
  act(both, '乙位', 1)
  act(both, '袋内取放', 1)
  assert.equal(weightHold(both.hands[1]).n, 2)
  act(both, '甲位', 1)
  assert.equal(signPocket(both, '甲位').slot, 1)
})
test('整袋移位不记录合格杯，橙盖滞留仍会超时', () => {
  const s = rider([380, 380])
  act(s, '乙位', 0)
  assert.equal(s.hands[0].readings, undefined)
  act(s, '甲位', 0)
  assert.equal(s.bays.甲位.readings, undefined)
  const t = rider()
  tick(t, 160)
  assert.equal(t.book.queue.length, 0)
  assert.equal(t.ledger.missed, 2)
  assert.equal(t.served, 0)
})

test('两人共享一台复秤，远程够不到，移到面前也只扣一次', () => {
  const s = room()
  s.money = 23
  const buy = (i) => command(s, i, { id: '取餐复秤', h: 0 })
  s.positions[0].x = -2
  assert.match(buy(0), /太远/)
  for (const p of s.positions) Object.assign(p, { x: 3.7, z: 1.4 })
  assert.match(buy(1), /还差/)
  s.money = 40
  buy(0)
  buy(1)
  assert.equal(s.ledger.flows.设备, -2400)
  assert.equal(s.bagScale, true)
})

test('急印只留实称杯号，提袋跨席、读档、抽杯再装都不伪造克数', () => {
  let s = rider()
  const id = s.bays.乙位.cups[0].label.id
  s.rushPrinter = true
  s.bands = [true,true]
  assert.match(act(s,'乙位',0), /袋签/)
  assert.match(reconcileTickets(s,id), /1号位左手袋签待复核 1 号/)
  assert.match(reconcileTickets(s,id), /1号位左手袋签 2 号/)
  s = room(JSON.parse(JSON.stringify(s)))
  s.positions[0].yaw = -Math.PI / 2
  s.positions[1].yaw = Math.PI / 2
  const pass = handoffs(s, () => true)
  assert.equal(pass.use(0, 0), '')
  assert.match(pass.use(1, 1, pass.view(1).seq), /接到/)
  assert.match(reconcileTickets(s,id), /2号位右手袋签 2 号/)
  s.bands.pop()
  assert.doesNotMatch(reconcileTickets(s,id), /袋签/)
  assert.equal(pass.use(1, 1), '')
  assert.match(pass.use(0, 0, pass.view(0).seq), /接到/)
  act(s,'甲位',0)
  assert.match(reconcileTickets(s,id), /甲位袋签 2 号/)
  assert.deepEqual(s.bays.甲位.readings.map(r=>r.n),[1])
  act(s,'抽甲位1',1)
  assert.deepEqual(s.bays.甲位.slip,[1])
  act(s,'甲位',1)
  assert.match(reconcileTickets(s,id), /甲位 2 号/)
  assert.equal(s.ledger.weighing.count,3)
})
