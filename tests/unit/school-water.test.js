import { startShift, reload } from '../../tools/sim/simulate-sports.mjs'
import { potRelay } from '../../src/pot-alert.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  schoolAfterOverlap,
  schoolWater,
  doubleBooking,
} from '../../tools/sim/simulate-school-water.mjs'
import { guide } from '../../src/guide.js'
import { room, command } from '../../src/coop.js'
import { act, tick, restore } from '../../src/shop.js'
import { trackPlaces, placeKey } from '../../src/occupancy.js'
import { waterBill } from '../../src/boiler.js'
const morning = schoolAfterOverlap()
test('年会叠运动会次日，校庆按签接茶与晚关阀两种补救，百杯收款逐项核算', () => {
  for (const [lead, mode, litres, discard] of [
    [11.2, 'extra', 48, 0],
    [0, 'extra', 49, 0],
    [0, 'pot', 49, 1],
    [0, 'auto', 49, 5],
  ]) {
    const { s, quote, shortage } = schoolWater(morning, lead, mode)
    const d = s.ledger
    assert.equal(s.phase, 'closed')
    assert.equal(d.errors + d.missed + d.spilled, 0)
    assert.equal(d.flows.售茶, 76000)
    assert.equal(s.served, 100)
    assert.equal(s.book.reviews[0].kind, '好评')
    assert.equal(d.water, litres)
    assert.equal(d.plannedLitres, 48)
    assert.equal(d.drainedWater, discard)
    assert.equal(d.flows.烧水费, -8 * (litres + discard))
    assert.equal(d.flows.茶底, -100 * (litres - 20))
    const costs = [
      '杯材',
      '鲜奶进货',
      '订干珠',
      '打包袋',
      '茶底',
      '糖浆',
      '烧水费',
    ].reduce((sum, k) => sum - d.flows[k], 0)
    assert.equal(
      costs - quote.packed.total - quote.prep.total,
      108 * (litres - 48) + discard * 8,
    )
    if (lead) {
      assert.equal(shortage, undefined)
      continue
    }
    assert.equal(shortage.number, 98)
    assert.equal(shortage.state.served, 96)
    assert.match(guide(shortage.state)[1], /只差一升/)
  }
})
test('共用黄牌，两席同时补一升，手上有杯不能补，连按和读档不超烧', () => {
  const s = room(schoolWater(morning, 0, 'extra').shortage.state)
  const places = trackPlaces()
  const id = '续烧一升'
  const revision = places.snapshot(s)[placeKey(id)]
  const press = (seat, id) =>
    places.apply(s, { id, revision }, seat, () =>
      command(s, seat, { id, h: 0 }),
    )
  act(s, '取杯', 0)
  assert.match(press(0, id), /空手/)
  assert.match(press(1, id), /再烧一升/)
  assert.match(press(0, '补水开关'), /状态已变/)
  assert.match(press(1, id), /状态已变/)
  assert.match(act(s, id, 1), /还没烧完/)
  tick(s, 0.7)
  const r = restore(JSON.parse(JSON.stringify(s)))
  tick(r, 6)
  assert.equal(r.boiler.litres, 2)
  assert.equal(waterBill(r), 392)
  assert.equal(r.ledger.extraLitres, 1)
})

test('第七天改接双百，按隔夜余料滚动订货，年会交完重载，同样走位趁焖珠接茶挽回校庆口碑', () => {
  const times = []
  for (const [reach, parallel] of [
    [0.3, false],
    [1.1, false],
    [1.1, true],
  ]) {
    let staged = 0
    const s = doubleBooking(morning, reach, parallel, {
      onStirred(s) {
        assert.match(potRelay(s), /接茶/)
      },
      onStaged(s) {
        staged++
        assert.match(potRelay(s), /茶在阀下/)
        if (staged > 1) return
        const back = reload(s)
        assert.equal(potRelay(back), potRelay(s))
        tick(back, 11)
        assert.match(potRelay(back), /空手回锅提篮/)
        for (const patch of [{ open: true }, { pearlLift: true }, { brew: 3 }])
          assert.equal(potRelay({ ...back, ...patch }), '')
        back.slots[1].label.void = true
        assert.equal(potRelay(back), '')
      },
    })
    times.push(s.book.reviews[0].wait)
    assert.equal(staged, parallel ? 10 : 0)
    const d = s.ledger
    assert.equal(s.phase, 'closed')
    assert.equal(s.served, 200)
    assert.equal(d.errors + d.missed + d.spilled, 0)
    assert.equal(d.water, 78)
    assert.equal(d.flows.烧水费, -624)
    assert.equal(d.flows.售茶, 146000)
    assert.deepEqual(
      s.book.reviews.slice(0, 2).map((r) => r.kind),
      [parallel ? '好评' : '久等', '好评'],
    )
  }
  assert.ok(times[0] > times[1] && times[1] > 2100 && times[2] <= 2100)
})
test('有货架感应才提前提醒，扣掉末颗瓜和零散茶包，后场已有货不重复订', () => {
  const s = reload(morning)
  act(s, '小叶接100', 0)
  startShift(s)
  act(s, '烧水机', 0)
  s.supply.eta = null
  s.supply.crates = 0
  s.leaves.eta = null
  delete s.leaves.dockBags
  s.leaves.packets = 0
  s.leaves.singles = 1
  assert.match(guide(s)[1], /缺 95 份瓜/)
  s.supply.stockLots[0].mini = true
  assert.match(guide(s)[1], /缺 98 份瓜/)
  s.supply.eta = 10
  assert.match(guide(s)[1], /只够泡 1 升/)
  s.rack = false
  assert.notEqual(guide(s)[0], '订茶')
})
