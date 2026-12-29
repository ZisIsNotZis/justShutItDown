import { beginStraws, nextStraw, strawOrder, strawStock } from '../../src/straws.js'
import { redPocket } from '../../src/packing.js'
import { room, command, asSeat } from '../../src/coop.js'
import { act, tick, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { trackPlaces } from '../../src/occupancy.js'
import { schedule } from '../../src/pickup.js'
import { occupant, pocketActions, bayIntent } from '../../src/bag-pocket.js'
import test from 'node:test'
import assert from 'node:assert/strict'

function order(split = false) {
  const s = room()
  s.book.locals = 10
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  for (let i = 0; i < 2; i++) {
    const bay = split && i ? '乙位' : '甲位'
    if (!s.bays[bay]) {
      act(s, '打包袋', 0)
      act(s, bay, 0)
    }
    act(s, '取杯', 1)
    act(s, '标签机', 1)
    Object.assign(s.hands[1], { tea: 380, lid: true, ice: false, until: 210 })
    act(s, bay, 1)
  }
  return s
}
test('骑手两袋并一袋，原袋留台，原杯签结算，空旧袋不退钱', () => {
  const s = order(true)
  const o = s.book.queue[0]
  tick(s, o.riderAt + 4 - s.time)
  assert.equal(s.served, 0)
  assert.match(guide(s)[1], /甲位杯盖.*装进乙位/)
  act(s, '抽甲位0', 0)
  assert.equal(guide(s)[0], '乙位')
  act(s, '乙位', 0)
  act(s, '乙位吸管', 0)
  act(s, '乙位吸管', 0)
  act(s, '乙位封袋', 0)
  tick(s, 3)
  assert.equal(s.served, 2)
  assert.deepEqual(s.bays.甲位.cups, [])
  act(s, '甲位', 0)
  act(s, '打包袋', 0)
  assert.equal(s.ledger.flows.打包袋, -50)
})
test('换掉退杯保留原格，补签一杯，核对重新计时', () => {
  let s = order()
  act(s, '甲位吸管', 0)
  act(s, '甲位吸管', 0)
  act(s, '甲位封袋', 0)
  s.bays.甲位.cups[0].tea = 50
  tick(s, s.book.queue[0].riderAt + 3.1 - s.time)
  assert.ok(s.bays.甲位.problem)
  act(s, '抽甲位0', 1)
  assert.equal(s.hands[1].tainted, '退杯')
  assert.equal(s.bays.甲位.problem, undefined)
  act(s, '倒掉', 1)
  tick(s, 0.5)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(occupant(s, pocketActions.get('抽甲位1')).label.n, 2)
  assert.match(act(s, '抽甲位1', 1), /洗手/)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  assert.equal(s.hands[0].label.n, 1)
  Object.assign(s.hands[0], { tea: 380, lid: true, ice: false, until: 210 })
  act(s, '甲位', 0)
  assert.deepEqual(s.bays.甲位.pockets, [1, 0])
  assert.equal(s.bays.甲位.straws, 2)
  assert.equal(schedule(s).length, 0)
  assert.equal(guide(s)[0], '清洗站')
  act(s, '清洗站', 1)
  assert.equal(guide(s)[0], '甲位封袋')
  act(s, '甲位封袋', 0)
  assert.equal(s.ledger.flows.补封签, -5)
  assert.equal(schedule(s)[0].at, s.time + 3)
  tick(s, 3)
  assert.equal(s.served, 2)
  assert.equal(s.ledger.errors, 1)
})
test('同快照可分取两格，拒收旧请求，不许远端抽杯或覆盖已有手持', () => {
  const s = order(),
    places = trackPlaces(),
    rev = places.snapshot(s)
  const take = (seat, id, h = 0) => {
    const data = { id, h, revision: rev[id] }
    return places.apply(s, data, seat, () => command(s, seat, data))
  }
  assert.match(take(0, '抽甲位0'), /太远/)
  s.positions[0].x = 3.1
  s.positions[1].x = 3.9
  take(0, '抽甲位0')
  assert.match(take(0, '抽甲位1'), /腾出/)
  assert.match(take(1, '抽甲位0'), /变了/)
  take(1, '抽甲位1')
  assert.deepEqual([s.hands[0].label.n, s.partner.hands[0].label.n], [1, 2])
  act(s, '甲位', 0)
  assert.match(take(1, '抽甲位0', 1), /变了/)
  assert.equal(s.bays.甲位.cups.length, 1)
})

test('联机配管按取餐位校验距离和换袋，双人同袋各补一支，超额不重置核单', () => {
  const s = order(),
    places = trackPlaces(),
    rev = places.snapshot(s)
  const data = { id: '甲位吸管', h: 0, revision: rev.甲位 }
  const take = (seat) =>
    places.apply(s, data, seat, () => command(s, seat, data))
  assert.match(take(0), /太远/)
  s.positions[0].x = 3.1
  s.positions[1].x = 3.85
  s.partner.dirty[0] = true
  assert.match(take(1), /洗手/)
  s.partner.dirty[0] = false
  assert.match(take(0), /1\/2/)
  assert.equal(schedule(s).length, 0)
  tick(s, 1)
  assert.match(take(1), /2\/2/)
  assert.equal(schedule(s).length, 0)
  act(s, '甲位封袋', 0)
  const at = schedule(s)[0].at
  tick(s, 1)
  take(0)
  assert.equal(s.bays.甲位.straws, 2)
  assert.equal(schedule(s)[0].at, at)
  act(s, '甲位', 0)
  assert.match(take(1), /变了/)
})

test('搭档已封袋时旧抽杯失效，先抽杯再装回也要重新确认封签', () => {
  const s = order()
  s.positions[0].x = 3.2
  s.positions[1].x = 3.8
  for (let i = 0; i < 2; i++) act(s, '甲位吸管', 0)
  const places = trackPlaces()
  const fromSnapshot = () => {
    const rev = places.snapshot(s)
    return (id, seat) => {
      const data = { id, revision: rev[id], h: 0 }
      return places.apply(s, data, seat, () => command(s, seat, data))
    }
  }
  const first = fromSnapshot()
  assert.match(first('抽甲位0', 1), /抽出/)
  command(s, 1, { id: '甲位', h: 0 })
  assert.match(first('甲位封袋', 0), /变了/)
  assert.equal(schedule(s).length, 0)
  const next = fromSnapshot()
  assert.match(next('甲位封袋', 0), /已封袋/)
  assert.match(next('抽甲位1', 1), /变了/)
  assert.ok(s.bays.甲位.sealed)
  assert.equal(s.partner.hands[0], null)
  assert.match(fromSnapshot()('抽甲位1', 1), /撕开封签/)
  assert.equal(schedule(s).length, 0)
})
test('骑手已到，没封不取，抽杯重封只扣一次并从头核袋', () => {
  let s = order()
  for (let i = 0; i < 2; i++) act(s, '甲位吸管', 0)
  tick(s, 50)
  assert.equal(s.served, 0)
  act(s, '甲位封袋', 0)
  tick(s, 2.9)
  act(s, '抽甲位1', 1)
  act(s, '甲位', 1)
  tick(s, 2)
  assert.equal(s.served, 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.ok(s.bays.甲位.torn)
  act(s, '甲位封袋', 0)
  tick(s, 1)
  act(s, '甲位封袋', 1)
  tick(s, 1.99)
  assert.equal(s.served, 0)
  tick(s, 0.02)
  assert.equal(s.served, 2)
  assert.equal(s.ledger.flows.补封签, -5)
})

test('配管后等到茶底过期，提示取袋换杯，不能拿封签遮住异常', () => {
  const s = order()
  for (let i = 0; i < 2; i++) act(s, '甲位吸管', 0)
  s.bays.甲位.cups[0].until = s.time + 0.1
  tick(s, 0.2)
  assert.match(act(s, '甲位封袋', 0), /异常/)
  assert.equal(guide(s)[0], '甲位')
  act(s, '甲位', 0)
  assert.match(guide(s)[1], /取出第 1 杯/)
})
test('袋牌抽红盖按真实格位，保留合格杯复秤，配方错误未查出时不代选', () => {
  const s = order()
  const bag = s.bays.甲位
  bag.pockets = [3, 1]
  bag.readings = [{ n: 1 }, { n: 2 }]
  bag.cups[1].tea = 50
  assert.equal(redPocket(s, '甲位'), undefined)
  bag.cups[1].until = s.time
  const red = redPocket(s, '甲位')
  assert.deepEqual(red, { slot: 1, action: '抽甲位1', number: 2 })
  act(s, red.action, 0)
  assert.deepEqual(bag.pockets, [3])
  assert.deepEqual(bag.readings, [{ n: 1 }])
  assert.equal(redPocket(s, '甲位'), undefined)
})

// Queue a real seat's click against its current view, then let the other
// person work on the same bag before this command reaches the host.
function delayedClick(s, places, seat, h) {
  const id = '甲位'
  s.positions[seat].x = seat ? 3.88 : 3.06
  const packet = {
    id,
    h,
    revision: places.snapshot(s)[id],
    bagIntent: asSeat(s, seat, () => bayIntent(s, id, h)),
  }
  return () => places.apply(s, packet, seat, () => command(s, seat, packet))
}
test('两人按同一快照装杯都有效，重复装杯请求不能变成提袋', () => {
  const s = order(),
    places = trackPlaces()
  s.positions[0].x = 3.06
  s.positions[1].x = 3.88
  command(s, 0, { id: '抽甲位0', h: 0 })
  command(s, 1, { id: '抽甲位1', h: 1 })
  const first = delayedClick(s, places, 0, 0),
    second = delayedClick(s, places, 1, 1)
  const stale = delayedClick(s, places, 1, 0)
  first()
  second()
  assert.match(second(), /袋内变了/)
  assert.match(stale(), /袋内变了/)
  assert.deepEqual(
    s.bays.甲位.cups.map((c) => c.label.n),
    [1, 2],
  )
  assert.deepEqual(s.partner.hands, [null, null])
})
test('抽杯放回、配管、封签分别使旧提袋操作失效，重看后可提', () => {
  const s = order(),
    places = trackPlaces()
  const lift = () => delayedClick(s, places, 1, 0)
  const before = lift()
  act(s, '抽甲位1', 0)
  act(s, '甲位', 0)
  assert.match(before(), /袋内变了/)
  const noStraw = lift()
  act(s, '甲位吸管', 0)
  assert.match(noStraw(), /袋内变了/)
  act(s, '甲位吸管', 0)
  const open = lift()
  act(s, '甲位封袋', 0)
  assert.match(open(), /袋内变了/)
  lift()()
  assert.ok(s.partner.hands[0].sealed)
  assert.equal(s.bays.甲位, null)
})

test('一盒见底时两个席位的旧抽管和旧换管都不改变新盒', () => {
  const s = order()
  s.positions[0].x = 3.1
  s.positions[1].x = 3.85
  s.strawBins = { 甲位: 1 }
  const draw = (seat, emptyStraws) =>
    command(s, seat, { id: '甲位吸管', h: 0, emptyStraws })
  assert.match(draw(0, false), /1\/2/)
  assert.match(draw(1, false), /已变/)
  assert.equal(strawStock(s, '甲位'), 0)
  assert.equal(s.ledger.flows.独立吸管, undefined)
  assert.match(draw(1, true), /换好/)
  assert.match(draw(0, true), /已变/)
  assert.equal(strawStock(s, '甲位'), 10)
  assert.match(draw(0, false), /2\/2/)
  assert.equal(strawStock(s, '甲位'), 9)
  assert.equal(strawStock(s, '乙位'), 10)
  assert.equal(s.ledger.flows.独立吸管, -30)
  assert.equal(s.bays.甲位.straws, 2)
})
test('按住只续配原位原袋，复秤报警时仍能手动先放单支', () => {
  const s = order()
  const hold = beginStraws(s, '甲位吸管', 0)
  assert.equal(nextStraw(s, hold, 0), 'wait')
  act(s, '甲位吸管', 0)
  assert.equal(nextStraw(s, hold, 0), 'insert')
  act(s, '甲位', 1)
  act(s, '甲位', 1)
  assert.equal(nextStraw(s, hold, 0), 'stop')
  const bag = s.bays.甲位
  bag.readings = [{ held: true, n: 1 }]
  assert.equal(strawOrder(s, bag), undefined)
  assert.equal(beginStraws(s, '甲位吸管', 0), null)
  bag.cups[1].tainted = true
  act(s, '甲位吸管', 0)
  assert.equal(strawStock(s, '甲位'), 9)
  bag.cups[1].tainted = false
  act(s, '甲位吸管', 0)
  assert.equal(strawStock(s, '甲位'), 8)
})
