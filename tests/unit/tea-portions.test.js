import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { waterBill, heat, drawWater } from '../../src/boiler.js'
import { teaLitres, teaRackSpace, teaRackIntent } from '../../src/tea-stock.js'
import { prepReport, plannedWater } from '../../src/prep-screen.js'
import { lastBrewReview } from '../../src/brew.js'
import { packetGuide, teaPlan } from '../../src/tea-plan.js'
import { openingLitres } from '../../src/opening-tea.js'
import { service } from '../../tools/sim/simulate-counter-service.mjs'
import { financed } from '../../tools/sim/simulate-finance.mjs'

test('双人换档、迟到的取包、茶盒回库与最后半升守恒', () => {
  const s = room()
  const take = (teaHalf) => command(s, 1, { id: '小茶包', h: 0, teaHalf })
  act(s, '半升档', 0)
  assert.match(take(false), /档位已变/)
  assert.equal(teaLitres(s.leaves), 15)
  take(true)
  assert.equal(teaRackSpace(s), 0)
  assert.equal(s.partner.hands[0].litres, 0.5)
  act(s, '整升档', 0)
  assert.equal(s.leaves.half, false)
  act(s, '烧水机', 0)
  tick(s, 1)
  command(s, 1, { id: '泡茶', h: 0 })
  assert.equal(s.batch, 500)
  assert.equal(teaRackSpace(s), 0.5)
  s.leaves.eta = 0
  act(s, '收茶', 0)
  act(s, '茶包', 0)
  assert.equal(s.hands[0].litres, 14.5)
  act(s, '收茶', 0)
  assert.equal(s.leaves.dockBags, 14.5)
  assert.equal(teaLitres(s.leaves), 15)
  act(s, '整升档', 0)
  s.leaves.packets = 0
  s.leaves.singles = 0.5
  take(false)
  assert.equal(s.partner.hands[0].litres, 0.5)
  assert.equal(teaLitres(s.leaves), 0)
  assert.equal(s.ledger.flows.茶底, -50)
})

test('半升开早按单烧水，小禾连拿三份，中途存读档不重扣', () => {
  let s = fresh()
  s.money = 160
  s.book.office = { qty: 5, take: 5 }
  for (const id of [
    '装备料屏',
    '请备料员',
    '店员备瓜',
    '烧水机',
    '半升档',
    '按单烧水',
    '开早首桶',
  ])
    act(s, id, 0)
  assert.equal(plannedWater(s), 1.5)
  assert.equal(prepReport(s).batch.tea, 0)
  assert.equal(openingLitres(s), 1.5)
  assert.equal(teaPlan(s).litres, 1.5)
  for (let i = 0; i < 100 && !s.prepper.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.prepper.hands[0]?.litres, 0.5)
  s = restore(structuredClone(s))
  tick(s, 20)
  assert.equal(s.tea, 1500)
  assert.equal(s.prepper.firstLitres, 1.5)
  assert.equal(teaLitres(s.leaves), 13.5)
  assert.equal(s.ledger.water, 1.5)
  assert.equal(s.ledger.flows.茶底, -150)
  assert.equal(waterBill(s), 12)
  assert.ok(s.boiler.hold)
  assert.equal(s.boiler.litres, 0)
  s.tea = 600
  assert.deepEqual(lastBrewReview(s), {
    litres: 1.5,
    drawn: 900,
    needed: 1,
    cents: 50,
  })
})

test('半升切回整升，余半格补满后不空烧，粗细步热量相等', () => {
  for (const frames of [1, 100]) {
    const s = fresh()
    act(s, '半升档', 0)
    act(s, '烧水机', 0)
    heat(s, 10)
    drawWater(s, 0.5)
    act(s, '整升档', 0)
    for (let i = 0; i < frames; i++) heat(s, 2 / frames)
    assert.equal(s.boiler.litres, 5)
    assert.equal(s.boiler.progress, 0)
    assert.equal(waterBill(s), 44)
    assert.equal(s.ledger.water, 0.5)
  }
})

test('同一份第七天开早档，百杯与散客共用主备桶，末桶只泡一升半', () => {
  const { s } = financed(false)
  let tail
  const run = service(
    s,
    900,
    (state, id, text) => {
      if (id === '小茶包' && text.includes('备桶缺口')) tail = text
    },
    ['半升档'],
  )
  assert.match(tail, /1330 ml.*1\.5 升/)
  assert.equal(run.cups, 173)
  assert.equal(run.missed + run.errors + run.spilled, 0)
  assert.equal(run.wasteTea, 170)
  assert.equal(run.cash, 963.95)
})

test('半升冷机预投后切回整升，水够才开仓，存档和长短帧都不吞包', () => {
  for (const frames of [1, 200]) {
    let s = fresh()
    s.money = 300
    for (const id of [
      '自动提篮',
      '装预投仓',
      '半升档',
      '小茶包',
      '预投茶包',
      '整升档',
      '烧水机',
    ])
      act(s, id, 0)
    tick(s, 0.8)
    assert.equal(s.loader.packet.litres, 0.5)
    assert.equal(s.ledger.water, undefined)
    s = restore(structuredClone(s))
    for (let i = 0; i < frames; i++) tick(s, 8.3 / frames)
    assert.equal(s.tea, 500)
    assert.equal(s.ledger.water, 0.5)
    assert.equal(s.ledger.flows.茶底, -50)
    assert.equal(s.ledger.preloaded.batches, 1)
    assert.equal(s.ledger.preloaded.litres, 0.5)
    assert.equal(teaRackSpace(s), 0.5)
  }
})
test('跨日余半包与后场余盒仍可合并，不占用手中干茶的退架空间', () => {
  const s = fresh()
  act(s, '半升档', 0)
  act(s, '烧水机', 0)
  tick(s, 1)
  act(s, '小茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 8)
  for (const id of [
    '泡茶',
    '取茶渣',
    '倒掉',
    '清洗站',
    '扎袋',
    '厨余桶',
    '清洗站',
    '烧水机',
  ])
    act(s, id, 0)
  tick(s, 2)
  const close = act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', close)
  act(s, '次日', 0)
  const next = restore(structuredClone(s))
  assert.equal(next.leaves.half, true)
  assert.equal(teaLitres(next.leaves), 14.5)
  next.leaves.eta = 0
  act(next, '小茶包', 0)
  act(next, '收茶', 1)
  act(next, '茶包', 1)
  assert.equal(next.hands[1].litres, 14.5)
  act(next, '茶包', 0)
  assert.equal(teaLitres(next.leaves), 15)
})

test('收尾可省半升才提示，整组也能改取小包，未合算的多单不误报', () => {
  const s = fresh()
  s.book.accepting = false
  s.book.queue = [{ left: 8 }]
  const line = (ml) =>
    packetGuide(s, 0, { ml, litres: Math.ceil(ml / 1000), backup: true })[1]
  assert.match(line(2230), /取整组.*退半升/)
  assert.match(line(1500), /可少泡半升/)
  assert.doesNotMatch(line(1850), /可少泡半升/)
  s.book.queue.push({ left: 2 })
  assert.doesNotMatch(line(1500), /可少泡半升/)
})

test('整组拆退后换班读档，备桶够量不再催添包，茶架只补空位', () => {
  let s = fresh()
  act(s, '茶包', 0)
  act(s, '退半升', 0)
  s = restore(structuredClone(s))
  assert.equal(s.hands[0].litres, 2.5)
  assert.equal(teaLitres(s.leaves), 12.5)
  assert.equal(teaRackSpace(s), 0)
  assert.equal(
    packetGuide(s, 0, { ml: 2230, litres: 3, backup: true }),
    undefined,
  )
  assert.equal(
    packetGuide(s, 0, { ml: 2510, litres: 3, backup: true })[0],
    '小茶包',
  )
  act(s, '烧水机', 1)
  tick(s, 5)
  act(s, '泡茶', 0)
  assert.equal(s.batch, 2500)
  assert.equal(s.ledger.flows.茶底, -250)
  assert.equal(teaRackSpace(s), 2.5)
})

test('连续退半升只动指定手，过时指令不拆第二份，最后半包退完腾手', () => {
  const s = room()
  const send = (teaHeld) => command(s, 1, { id: '退半升', h: 1, teaHeld })
  command(s, 1, { id: '小茶包', h: 1 })
  send(1)
  assert.match(send(1), /茶量已变/)
  assert.equal(s.partner.hands[1].litres, 0.5)
  assert.equal(teaLitres(s.leaves), 14.5)
  send(0.5)
  assert.equal(s.partner.hands[1], null)
  assert.equal(teaLitres(s.leaves), 15)
})

test('两席抢拿同一桶干茶，迟到的取袋不变成多拿、退袋或再次添量', () => {
  for (const id of ['小茶包', '茶包']) {
    const s = room()
    const cmd = { id, h: 0, teaRack: teaRackIntent(s, id, 0) }
    command(s, 1, cmd)
    const litres = id === '茶包' ? 3 : 1
    for (const seat of [0, 1])
      assert.match(command(s, seat, cmd), /重新核对茶量/)
    assert.equal(s.hands[0], null)
    assert.equal(s.partner.hands[0].litres, litres)
    assert.equal(teaLitres(s.leaves), 15 - litres)
    // A deliberate second preparation remains possible.
    command(s, 0, { ...cmd, teaRack: teaRackIntent(s, id, 0) })
    assert.equal(s.hands[0].litres, litres)
    assert.equal(teaLitres(s.leaves), 15 - 2 * litres)
  }
})
