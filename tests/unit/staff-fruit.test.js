import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { fruitShortfall } from '../../src/staff-fruit.js'
import { room, command } from '../../src/coop.js'
import { line } from '../../tools/sim/simulate-line.mjs'
import { cup } from '../../src/prep.js'
function start(auto = false) {
  const s = fresh()
  s.money = 100
  if (auto) act(s, '切配机', 0)
  for (const a of ['接单开关', '接单开关', '请店员', '店员备瓜']) act(s, a, 0)
  return s
}
test('员工按实单备瓜，洗好途中读档，手切和机切分别保留一批果料与果皮', () => {
  for (const auto of [false, true]) {
    const s = start(auto)
    tick(s, 6.8)
    assert.ok(s.prep.sink.remaining > 0)
    assert.equal(s.staff.task, '等冲洗')
    tick(s, 1.5)
    assert.equal(s.staff.hands[0].washed, true)
    const t = restore(JSON.parse(JSON.stringify(s)))
    tick(t, 15)
    assert.equal(t.supply.stock, 1)
    assert.equal(t.staff.fruitLoaded, 1)
    assert.equal(t.prep.rinds, 1)
    assert.equal(t.melon, 5)
    assert.equal(t.ledger.flows.整瓜, -500)
    assert.equal(t.prep.cutter?.finished ?? 0, +auto)
    assert.equal(new Set(t.fruitDates).size, 1)
    assert.equal(fruitShortfall(t), 0)
  }
})
test('混单扣除有效的手持、袋中与无签瓜杯，台上过期瓜和错签杯不能顶数', () => {
  const s = room(start())
  const o = s.book.queue[0]
  o.items = [
    'jasmine',
    'pink',
    'melon',
    'melon',
    'melon',
    'melon',
    'melon',
    'pink',
  ].map((drink) => ({ drink }))
  o.items[7].done = true
  o.qty = 8
  o.left = 7
  const drink = (n) => ({ ...cup(), fruit: true, label: { id: o.id, n } })
  s.slots[0] = drink(1)
  s.slots[3] = { ...drink(5), tainted: true }
  s.slots[4] = { ...drink(6), until: 0 }
  s.slots[5] = { ...cup(), fruit: true }
  s.hands[1] = { tool: '瓜盆', dates: [0, 40], count: 2 }
  s.partner.hands[0] = drink(2)
  s.bays.甲 = { cups: [drink(3)] }
  s.melon = 1
  s.fruitDates = [0]
  assert.equal(fruitShortfall(s), 2)
  s.prep.catchDates = [90, 90]
  assert.equal(fruitShortfall(s), 0)
})
test('搭档接管冲洗，员工不再取第二颗，撤单时手中的净瓜放回筐', () => {
  const s = room(start())
  tick(s, 7.6)
  tick(s, 0.25)
  command(s, 1, { id: '洗瓜', h: 0 })
  assert.equal(s.partner.hands[0].washed, true)
  tick(s, 4)
  assert.equal(s.supply.stock, 1)
  assert.equal(s.prep.sink, null)
  command(s, 1, { id: '切瓜', h: 0 })
  tick(s, 9)
  assert.equal(s.melon, 5)
  const t = start()
  tick(t, 8.2)
  t.book.queue[0].due = t.time
  tick(t, 3)
  assert.equal(t.book.queue.length, 0)
  assert.equal(t.supply.stock, 2)
  assert.deepEqual(t.staff.hands, [null, null])
  assert.equal(t.prep.board, null)
  assert.equal(t.melon, 0)
})
test('不自动赊账，皮桶满停工，清皮后备料并送到后台', () => {
  const s = start(true)
  s.layout.加瓜 = '后台'
  act(s, '店员补瓜', 0)
  s.money = 0
  s.supply.stock = s.supply.consigned = 0
  tick(s, 8)
  assert.equal(s.money, 0)
  assert.match(s.staff.task, /筐/)
  s.supply.stock = 1
  s.prep.rinds = 4
  tick(s, 8)
  assert.equal(s.supply.stock, 1)
  assert.match(s.staff.task, /皮桶/)
  act(s, '清果皮', 0)
  tick(s, 25)
  assert.equal(s.staff.fruitMoved, 5)
  assert.equal(s.melon, 5)
  assert.deepEqual(s.staff.hands, [null, null])
  assert.equal(s.clean.hands[0], true)
})
test('百杯分工对照，实单出齐后不多切，清场结算', () => {
  const rows = []
  for (const staffPrep of [false, true])
    for (const cutter of [false, true])
      for (const style of ['常规', '早搬', ...(staffPrep ? ['接力'] : [])]) {
        const { s, seconds, actions, walked, staffMetres } = line({
          rolling: true,
          staffPrep,
          cutter,
          earlyCrates: style === '早搬',
          assist: style === '接力',
        })
        const d = s.history[0]
        assert.equal(d.cups, 100)
        assert.equal(d.wasteFruit, 0)
        assert.equal(s.prep.finished, 20)
        assert.equal(s.phase, 'closed')
        if (style !== '接力') assert.equal(d.staffLoaded, staffPrep ? 20 : 0)
        else assert.ok(d.staffLoaded > 0 && d.staffLoaded < 20)
        rows.push([
          style,
          staffPrep,
          cutter,
          d.staffLoaded,
          seconds.toFixed(1),
          actions,
          walked.toFixed(1),
          staffMetres.toFixed(1),
        ])
      }
  console.log('百杯路线、委派、机切、员工上板、秒、玩家动作、双方米数', rows)
})

test('净瓜拿起后筐已补满又撤单，原瓜回池，机切不启动', () => {
  const s = start(true)
  tick(s, 8.2)
  assert.equal(s.staff.hands[0].washed, true)
  s.supply.stock = 2
  s.book.queue[0].due = s.time
  tick(s, 5)
  assert.deepEqual(s.prep.sink, { remaining: 0, through: 4 })
  assert.equal(s.prep.board, null)
  assert.equal(s.melon, 0)
  assert.equal(s.staff.fruitLoaded, undefined)
})

function machineOrder(qty) {
  const s = start(true)
  Object.assign(s.book.queue[0], { qty, left: qty })
  return s
}
test('机切十杯，上一颗出料时下一颗已在冲洗，存读后不重复领瓜', () => {
  const s = machineOrder(10)
  tick(s, 10.6)
  assert.ok(s.prep.board.cuts >= 3)
  assert.ok(s.prep.sink.remaining > 0)
  assert.equal(s.staff.task, '等冲洗')
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(t, 5)
  assert.equal(t.melon, 10)
  assert.equal(t.prep.cutter.finished, 2)
  assert.equal(t.staff.fruitLoaded, 2)
  assert.equal(t.ledger.flows.整瓜, -1000)
  assert.equal(new Set(t.fruitDates).size, 2)
})
test('机切只够一颗的订单、盒位或皮桶空间都不提前取第二颗', () => {
  for (const limit of ['订单', '盒位', '皮桶']) {
    const s = machineOrder(limit === '订单' ? 5 : 10)
    if (limit === '皮桶') s.prep.rinds = 3
    if (limit === '盒位') {
      s.melon = 1
      s.fruitDates = [200]
    }
    tick(s, 13)
    assert.equal(s.supply.stock, 1)
    assert.equal(s.prep.sink, null)
    assert.equal(s.prep.cutter.finished, 1)
  }
})
test('机切期间玩家接手剩余订单，员工把尚未下水的第二颗退筐', () => {
  const s = machineOrder(6)
  tick(s, 10)
  assert.equal(s.staff.hands[0]?.washed, false)
  s.hands[1] = { ...cup(), fruit: true }
  tick(s, 4)
  assert.equal(s.supply.stock, 1)
  assert.equal(s.prep.sink, null)
  assert.equal(s.melon, 5)
})
test('阿满兼装袋时先回候单位置，机切结束后仍能接续备瓜', () => {
  const s = machineOrder(10)
  act(s, '店员装袋', 0)
  tick(s, 10.6)
  assert.equal(s.staff.bagging, true)
  assert.equal(s.supply.stock, 1)
  assert.equal(s.prep.sink, null)
  tick(s, 11)
  assert.equal(s.melon, 10)
})
