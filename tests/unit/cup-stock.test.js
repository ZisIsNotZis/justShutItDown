import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function load(s) {
  act(s, '整包杯', 0)
  act(s, '取杯', 0)
  assert.equal(s.cupStock, 10)
}
test('手持整包读档、装架跨日，余一只时双抽只补一只散杯', () => {
  let s = fresh()
  act(s, '整包杯', 0)
  assert.equal(s.money, 27.6)
  s = reload(s)
  act(s, '取杯', 0)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  assert.equal(s.history[0].cupSupply.rack, 10)
  assert.equal(s.history[0].cupSupply.packs, 1)
  act(s, '次日', 0)
  assert.equal(s.ledger.cupSupply.cents, 0)
  assert.equal(s.cupStock, 10)
  for (let i = 0; i < 9; i++) {
    act(s, '取杯', 0)
    act(s, i, 0)
  }
  assert.equal(s.cupStock, 1)
  act(s, '双抽杯', 0)
  assert.ok(s.hands.every(Boolean))
  assert.equal(s.ledger.flows.杯材, -30)
  assert.equal(s.cupStock, 0)
})
test('混摞按包内优先出杯，退还每种余量只退散买的部分', () => {
  for (let n = 0; n <= 5; n++)
    for (let used = 0; used < 5; used++) {
      let s = fresh()
      load(s)
      s.cupStock = n
      act(s, '五连杯', 0)
      for (let i = 0; i < used; i++) act(s, i, 0)
      s = reload(s)
      act(s, '五连杯', 0)
      assert.equal(s.cupStock, Math.max(0, n - used))
      assert.equal(s.ledger.cupSupply.loose, Math.max(0, used - n))
      assert.equal(s.ledger.cupSupply.cents, -s.ledger.flows.杯材)
      assert.equal(s.ledger.flows.杯材, -240 - 30 * Math.max(0, used - n))
    }
})
test('两人共用一个装架位，未用完的摞也要留退杯空间', () => {
  const s = room()
  s.positions[0].x = -1.8
  s.positions[1].x = -1.14
  const use = (seat, id, h = 0) => command(s, seat, { id, h })
  use(0, '整包杯')
  assert.match(use(1, '整包杯'), /余杯/)
  use(0, '取杯')
  use(0, '五连杯')
  use(1, '五连杯')
  assert.equal(s.cupStock, 0)
  assert.match(use(1, '整包杯', 1), /余杯/)
  use(0, '五连杯')
  use(1, '五连杯')
  assert.equal(s.cupStock, 10)
  assert.equal(s.money, 27.6)
})
test('余额不足、脏手或手被占用不拆包不扣钱', () => {
  const s = fresh()
  s.money = 2
  assert.match(act(s, '整包杯', 0), /散买/)
  s.money = 3
  s.clean.hands[0] = true
  assert.match(act(s, '整包杯', 0), /洗手/)
  act(s, '取杯', 1)
  act(s, '整包杯', 1)
  assert.equal(s.money, 2.7)
  assert.equal(s.hands[1].tea, 0)
})
test('另一只手不能绕过余杯归位，归架后全包留到明天', () => {
  const s = fresh()
  load(s)
  act(s, '五连杯', 0)
  act(s, '打烊', 1)
  assert.equal(s.phase, 'prep')
  act(s, '五连杯', 0)
  act(s, '打烊', 1)
  act(s, '次日', 1)
  assert.equal(s.day, 2)
  assert.equal(s.cupStock, 10)
})

test('三包在途读档，隔夜齐到，三十只用完再订才扣第二笔', () => {
  let s = fresh()
  act(s, '订杯', 0)
  tick(s, 7)
  s = reload(s)
  assert.equal(s.cupDock.eta, 11)
  act(s, '收杯', 1)
  assert.equal(s.hands[1], null)
  act(s, '订杯', 0)
  assert.equal(s.money, 23.7)
  act(s, '打烊', 0)
  assert.equal(s.history[0].cupSupply.transit, true)
  assert.equal(s.history[0].cupSupply.dock, 3)
  act(s, '次日', 0)
  assert.equal(s.cupDock.eta, 0)
  for (let i = 0; i < 3; i++) {
    act(s, '整包杯', 1)
    assert.equal(s.hands[1], null)
    act(s, '收杯', 1)
    s = reload(s)
    act(s, '取杯', 1)
    assert.equal(s.cupStock, 10)
    for (let j = 0; j < 2; j++) {
      act(s, '五连杯', 0)
      for (let k = 3; k < 8; k++) {
        act(s, k, 0)
        act(s, k, 1)
        act(s, '倒掉', 1)
        act(s, '清洗站', 1)
      }
    }
    assert.equal(s.cupStock, 0)
    assert.equal(s.hands[0], null)
  }
  assert.equal(s.cupDock.packs, 0)
  assert.equal(s.ledger.flows.杯材, undefined)
  act(s, '订杯', 0)
  assert.equal(s.ledger.flows.杯材, -630)
})
test('后场收杯检查距离、脏手和双人抢拿，只取走一包', () => {
  const s = room()
  const run = (seat, id) => command(s, seat, { id, h: 0 })
  s.positions[0].x = 3
  assert.match(run(0, '订杯'), /太远/)
  s.positions[0].x = -1.94
  s.positions[1].x = -1.06
  run(0, '订杯')
  run(1, '订杯')
  tick(s, 18)
  s.clean.hands[0] = true
  assert.match(run(0, '收杯'), /洗手/)
  run(1, '收杯')
  s.clean.hands[0] = false
  run(0, '收杯')
  assert.equal(s.hands[0], null)
  assert.equal(s.partner.hands[0]?.count, 10)
  assert.equal(s.cupDock.packs, 2)
  assert.equal(s.ledger.flows.杯材, -630)
})

import { columnCount } from '../../src/cup-stock.js'
import { fourRush } from '../../tools/sim/simulate-four-bookings.mjs'
import { transfer } from '../../src/transfer.js'
test('两人补双列，留足五连杯归架空间，跨列双抽从两侧取', () => {
  const s = room()
  s.positions[0].x = -1.8
  s.positions[1].x = -1.14
  const use = (seat, id, h = 0) => command(s, seat, { id, h })
  use(0, '双列杯架')
  use(1, '双列杯架')
  assert.equal(s.money, 18)
  load(s)
  use(0, '五连杯')
  use(1, '整包杯')
  use(1, '取杯')
  assert.equal(s.cupStock, 15)
  use(0, '五连杯')
  assert.equal(s.cupStock, 20)
  for (let i = 0; i < 9; i++) {
    use(0, '取杯')
    act(s, i, 0)
  }
  assert.deepEqual([columnCount(s, 0), columnCount(s, 1)], [1, 10])
  use(0, '双抽杯')
  assert.deepEqual(
    transfer('双抽杯', 0, null, s.hands[0], s).map((m) => m.rackSide),
    [-1, 1],
  )
  assert.deepEqual([columnCount(s, 0), columnCount(s, 1)], [0, 9])
  use(1, '整包杯')
  use(1, '取杯')
  assert.deepEqual([columnCount(s, 0), columnCount(s, 1)], [10, 9])
  assert.equal(s.ledger.flows.杯材, -720)
})
test('双列两手备两包，十六杯预订中途不用补，仍需等末位预订客', () => {
  for (const reach of [0, 0.3, 0.55, 0.72]) {
    for (const rack of ['single', 'twin']) {
      const { s, paid } = fourRush('shared', reach, undefined, rack)
      assert.equal(s.cupStock, 4)
      assert.equal(s.cupDock.packs, 1)
      assert.equal(s.ledger.flows.杯材, -630)
      assert.equal(s.ledger.flows.售茶, 14400)
      assert.equal(s.staff.packed, 16)
      assert.ok(paid.at(-1)[1] <= 153.1)
    }
  }
})

test('付过钱的散杯归架不退款，读档再取不重复扣钱，带签、有料、脏手不入架', () => {
  let s = fresh()
  act(s, '取杯', 0)
  const money = s.money
  const blank = s.hands[0]
  for (const extra of [{ label: { void: true } }, { tea: 1 }, { fruit: true },
    { tainted: true }, { stale: true }, { lid: true }, { sugar: 1 }, { dose: {} }]) {
    const c = s.hands[0] = { ...blank, ...extra }
    act(s, '取杯', 0)
    assert.equal(s.hands[0], c)
  }
  s.hands[0] = blank
  s.clean.hands[0] = true
  act(s, '取杯', 0)
  assert.equal(s.hands[0], blank)
  s.clean.hands[0] = false
  assert.match(act(s, '取杯', 0), /空杯归架/)
  assert.equal(s.money, money)
  s = reload(s)
  act(s, '取杯', 1)
  assert.deepEqual(s.hands[1], blank)
  assert.equal(s.money, money)
  assert.equal(s.cupStock, 0)
})

test('两席抢最后一个归架位，迟到消息不反向抽杯，手中整包有预留', () => {
  const s = room()
  s.positions[0].x = -1.8
  s.positions[1].x = -1.14
  const draw = { id: '取杯', h: 0, rackHeld: false }
  const put = { ...draw, rackHeld: true }
  for (const seat of [0, 1]) command(s, seat, draw)
  assert.match(command(s, 0, draw), /手里有变化/)
  command(s, 1, { id: '整包杯', h: 1 })
  assert.match(command(s, 0, put), /没有余位/)
  command(s, 1, { id: '取杯', h: 1, rackHeld: '整包杯' })
  command(s, 0, { ...draw, h: 1 })
  assert.equal(s.cupStock, 9)
  assert.match(command(s, 0, put), /空杯归架/)
  assert.match(command(s, 0, put), /手里有变化/)
  assert.match(command(s, 1, put), /没有余位/)
  assert.ok(s.partner.hands[0])
  assert.equal(s.cupStock, 10)
})

test('无期限旧档里分茶倒空的杯也不能混回新杯架', () => {
  const s = fresh()
  act(s, '取杯', 0)
  act(s, '取杯', 1)
  s.hands[0].tea = 10
  act(s, '分茶手中', 0, 0.1)
  assert.equal(s.hands[1].tea, 10)
  assert.equal(s.hands[0].tea, 0)
  const t = reload(s)
  assert.match(act(t, '取杯', 0), /新空杯/)
  assert.ok(t.hands[0])
})
