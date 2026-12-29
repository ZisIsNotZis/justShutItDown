import test from 'node:test'
import assert from 'node:assert/strict'
import { crewWalk } from '../../tools/crew-walk.mjs'
import { walkIns, rush, supplyQueue, potQueue } from '../../tools/sim/simulate-crew.mjs'
import { prompt } from '../../tools/sim/simulate-pair-opening.mjs'
import { asSeat, command } from '../../src/coop.js'
import { handoffs } from '../../src/handoff.js'
import { act } from '../../src/shop.js'
import { pairContext, pairAdvice } from '../../src/crew-guide.js'
import { focusTicket } from '../../src/guide.js'

test('首杯后连做两杯西瓜茉莉和一杯纯茶，双席分签、续茶、跨帧恢复不重做', () => {
  const single = rush({ solo: true })
  for (const pace of [
    [1, 1],
    [0.5, 1],
    [1, 0.5],
    [1, 2],
    [2, 1],
    [1, 3],
    [3, 1],
  ]) {
    for (const reverse of [false, true]) {
      const { s, log, seconds, reloaded } = rush({
        pace,
        reverse,
        restore: true,
      })
      assert.equal(s.served, 4)
      assert.equal(s.ledger.errors + s.ledger.spilled + s.ledger.missed, 0)
      assert.equal(s.ledger.flows.售茶, single.s.ledger.flows.售茶)
      assert.equal(s.ledger.water, 2)
      assert.equal(s.printer.roll.length, 0)
      assert.equal(log.filter((x) => x[2] === '取杯').length, 3)
      assert.equal(log.filter((x) => x[2] === '加冰').length, 2)
      assert.equal(log.filter((x) => x[2] === '小茶包').length, 1)
      if (pace.every((n) => n === 1)) {
        assert.ok(reloaded)
        assert.ok(seconds < single.seconds)
        assert.equal(log.length, single.log.length)
      }
    }
  }
})

test('阀下杯交棒只看有效单和实物，脱岗、脏杯、未出签、骑手单不越单', () => {
  let pad
  rush({
    observe(s) {
      if (!pad && s.slots[1]?.label?.id === 2) pad = structuredClone(s)
    },
  })
  const focus = (s, seat = 0) =>
    focusTicket(s, true, pairContext(s, seat, true))
  assert.equal(focus(pad).id, 3)
  assert.equal(focus(pad).ice, false)
  assert.equal(focus(pad, null).id, 2)
  assert.equal(focus(pad, 1).ice, true)
  for (const change of [
    (s) => (s.slots[1].tainted = true),
    (s) => (s.printer.roll[0].at = s.time + 3),
    (s) => (s.book.queue[1].riderAt = s.time + 5),
    (s) => (s.book.queue[0].pickupAt = s.time + 30),
    (s) => (s.book.queue[1].qty = 2),
    (s) => (s.book.queue[0].remakes = { 1: true }),
  ]) {
    const s = structuredClone(pad)
    change(s)
    assert.equal(focus(s).id, 2)
  }
  for (const patch of [{ lid: true }, { tea: 303 }, { tainted: true }]) {
    const s = structuredClone(pad)
    Object.assign(s.slots[1], patch)
    s.open = true
    for (const seat of [0, 1])
      assert.equal(prompt(s, seat, true, true)[0], '茶阀')
  }
  pad.slots[1].ice = true
  pad.slots[1].milk = 200
  pad.open = true
  assert.equal(prompt(pad, 0, true, true)[0], '茶阀')
})

test('散签和空杯在不同人手里，面对面接来原杯再贴，下一张签不动', () => {
  for (const a of [0, 1])
    for (const h of [0, 1]) {
      const s = walkIns()
      s.positions[0].yaw = -Math.PI / 2
      s.positions[1].yaw = Math.PI / 2
      act(s, '标签机', a)
      asSeat(s, 1, () => act(s, '取杯', h))
      const original = s.partner.hands[h]
      assert.match(prompt(s, 0, true, true)[1], a ? /Y 接住/ : /U 接住/)
      assert.match(prompt(s, 1, true, true)[1], h ? /U 递空杯/ : /Y 递空杯/)
      const exchange = handoffs(s, () => true)
      exchange.use(1, h)
      exchange.use(0, 1 - a, exchange.view(0).seq)
      assert.equal(s.hands[1 - a], original)
      assert.match(prompt(s, 0, true, true)[1], /贴到手中杯/)
      act(s, '手中贴签', a)
      assert.equal(original.label.id, 2)
      assert.equal(s.printer.roll[0].id, 3)
    }
})

test('二号位按已收散单备料，暂缓、在途、余量和预算都能阻止重复采购', () => {
  const s = supplyQueue()
  const hint = (early = true) => prompt(s, 1, true, true, false, early)[0]
  assert.equal(prompt(s, 0, true, true)[0], '取杯')
  assert.equal(hint(), '订小奶')
  assert.equal(hint(false), null)
  s.dairy.eta = 12
  assert.equal(hint(), '订干珠')
  s.dry.eta = 15
  assert.equal(hint(), null)
  s.dry.eta = null
  s.dry.count = 1
  assert.equal(hint(), '珍珠锅')
  s.dairy.eta = null
  s.dry.count = 0
  s.money = 0
  assert.equal(hint(), null)
})

test('冰摇后接两杯珍珠鲜奶，二号位能走到订货处并在首杯交付前叫齐两路配送', () => {
  for (const reverse of [true, false]) {
    const { s, log } = rush({
      startState: supplyQueue(),
      walk: crewWalk(),
      pace: [0.45, 0.45],
      reverse,
    })
    const orders = log.filter((x) => String(x[2]).startsWith('订'))
    assert.deepEqual(
      orders.map((x) => x.slice(1, 3)),
      [
        [1, '订小奶'],
        [1, '订干珠'],
      ],
    )
    assert.ok(orders[1][0] < log.find((x) => x[2] === '出餐')[0])
    assert.deepEqual([s.served, s.ledger.errors, s.ledger.missed], [4, 0, 0])
  }
})

test('后门两人撞位时不能把箱子抬到搭档身上，让开后还能取原箱', () => {
  for (const seat of [0, 1]) {
    const s = walkIns()
    Object.assign(s.supply, { eta: 0, crates: 1, dockThrough: s.day + 1 })
    s.positions[seat] = { x: -3.32, z: 2, yaw: Math.PI }
    s.positions[1 - seat] = { x: -3.32, z: 2.49, yaw: 0 }
    const lift = () => command(s, seat, { id: '收货', h: 0 })
    assert.match(lift(), /让出后门/)
    assert.equal(s.supply.crates, 1)
    s.positions[1 - seat].x = -2
    assert.match(lift(), /双手搬运/)
    assert.equal(s.supply.crates, 0)
  }
})

test('二号位拆箱开半锅，阀下读档后不重扣，一号位接手提篮和出杯', () => {
  for (const pace of [
    [0.45, 0.45],
    [0.6, 0.4],
    [0.4, 0.65],
  ]) {
    for (const reverse of [false, true]) {
      const { s, log, reloaded } = rush({
        startState: potQueue(),
        walk: crewWalk(),
        pace,
        reverse,
        restore: (w) => w.kitchen.pot.stage === 'boiling',
      })
      assert.ok(reloaded)
      assert.equal(s.dry.count, 2)
      assert.equal(s.kitchen.pot.left, 1)
      assert.equal(s.kitchen.pot.stirs, 3)
      assert.equal(log.filter((x) => x[2] === '珍珠份量').length, 1)
      assert.ok(log.some((x) => x[1] === 1 && x[3]?.includes('开煮了')))
      assert.equal(s.ledger.errors, 0)
      assert.equal(s.ledger.missed, 0)
    }
  }
})

test('半锅计划只算有时间煮完的散单，暂缓不打断已经开火的搅拌', () => {
  const s = potQueue()
  const hint = (early = true) => prompt(s, 1, true, true, false, early)[0]
  assert.equal(hint(false), null)
  s.cartons.珍珠锅 = 0
  assert.equal(hint(), '珍珠份量')
  s.kitchen.tray = { stage: 'ready', left: 2, end: s.time }
  assert.equal(hint(), null)
  delete s.kitchen.tray
  for (const o of s.book.queue.slice(1)) o.due = s.time + 10
  assert.equal(hint(), null)
  Object.assign(s.kitchen.pot, { stage: 'boiling', left: 3, end: s.time + 10 })
  assert.equal(hint(false), '珍珠锅')
})

test('阀下有杯、茶还在浸泡，只有后档去订干珠，暂停或在途不催单', () => {
  const s = supplyQueue()
  s.brew = 6
  s.tea = 0
  for (const id of ['取杯', '标签机', 1]) act(s, id, 0)
  assert.equal(prompt(s, 0, true, true)[0], '泡茶')
  assert.equal(prompt(s, 1, true, true)[0], '订干珠')
  assert.equal(prompt(s, 1, true, true, false, false)[0], null)
  s.dry.eta = 10
  assert.equal(prompt(s, 1, true, true)[0], null)
  assert.equal(s.slots[1].label.id, 2)
})

test('团单续泡，量第二袋的人接着量，搭档等投茶后再取', () => {
  const s = walkIns()
  const advice = ['小茶包', '左键点蓝牌']
  const step = seat => asSeat(s, seat, () =>
    pairAdvice(s, pairContext(s, seat, true), advice))
  act(s, '小茶包', 1)
  assert.equal(step(1)[0], null)
  assert.equal(step(0)[0], '小茶包')
  act(s, '小茶包', 1)
  assert.equal(s.hands[1].litres, 2)
  act(s, '茶包', 1)
  assert.equal(step(1)[0], '小茶包')
})
