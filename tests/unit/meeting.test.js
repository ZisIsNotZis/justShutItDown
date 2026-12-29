import test from 'node:test'
import assert from 'node:assert/strict'
import { department } from '../../tools/meeting-fixture.mjs'
import { earned, open, serve } from '../../tools/sim/simulate-office.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { prepDemand } from '../../src/prep-screen.js'
import { orderLine } from '../../src/drinks.js'
import { invitation, visibleOffer } from '../../src/office.js'
import { guide } from '../../src/guide.js'
import { handoffRow } from '../../src/staff.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
test('只有加单履约后才会记住同事。五杯备料、回绝、重新承接和开门实签一致', () => {
  const old = earned(3)
  assert.equal(prepDemand(old).ice, 5)
  open(old)
  assert.ok(old.printer.roll.every((l) => l.ice))
  const s = department()
  assert.deepEqual(s.book.department, { from: 2, day: 2 })
  assert.match(
    invitation(s, visibleOffer(s)).join(' '),
    /同事.*4 份冰（5号去冰）/,
  )
  assert.equal(prepDemand(s).ice, 4)
  act(s, '小叶接0', 0)
  assert.equal(prepDemand(s).ice, 0)
  act(s, '小叶接5', 0)
  const t = reload(s)
  open(t)
  assert.deepEqual(
    t.printer.roll.map((l) => l.ice),
    [true, true, true, true, false],
  )
  assert.equal(prepDemand(t).ice, 4)
  const o = t.book.queue[0]
  assert.match(orderLine(o), /5号去冰/)
  act(t, '取杯', 0)
  act(t, '选签4/5', 0)
  Object.assign(t.hands[0], { fruit: true, hits: 4, tea: 300, lid: true })
  act(t, '窗口', 0)
  assert.match(orderLine(o), /余正常冰/)
  assert.equal(prepDemand(t).ice, 4)
  assert.equal(prepDemand(t).tea, 1200)
  for (let i = 0; i < 4; i++) serve(t)
  assert.equal(t.ledger.flows.售茶, 3500)
  assert.equal(t.ledger.partyGuest, undefined)
  assert.equal(t.book.office.qty, 30)
  assert.equal(t.book.office.noIce, undefined)
})
test('部门会从空茶桶按跟单做满五杯，末杯跳过制冰机，结清后约三十杯', () => {
  let s = department()
  open(s)
  const actions = []
  for (let i = 0; i < 650 && s.book.queue.length; i++) {
    const [id, text] = guide(s)
    if (/等绿灯|等三格|盯住|浸泡中|冲洗中|等珍珠/.test(text)) {
      tick(s, 0.12)
      continue
    }
    act(s, id, text.includes('右键') ? 1 : 0)
    actions.push(id)
    if (s.served === 4 && id === '出餐') s = reload(s)
    tick(s, 0.3)
  }
  assert.equal(s.served, 5)
  assert.equal(actions.filter((id) => id === '暴锤').length, 20)
  assert.equal(actions.filter((id) => id === '制冰机').length, 4)
  assert.equal(s.ledger.flows.售茶, 3500)
  assert.equal(s.book.office.qty, 30)
  assert.match(s.ledger.reply.text, /五号/)
})
test('阿满接五杯瓜底，双手装两袋，跨读档只用四份冰', () => {
  let s = department()
  for (const id of [
    '制冰机',
    '加冰',
    '请店员',
    '店员装袋',
    '接杯区域',
    '接杯区域',
  ])
    act(s, id, 0)
  open(s)
  assert.ok(handoffRow(s, s.book.queue[0]))
  for (let i = 3; i < 8; i++) {
    act(s, '取杯', 0)
    act(s, '标签机', 0)
    Object.assign(s.hands[0], {
      fruit: true,
      hits: 4,
      tea: 300,
      until: s.time + 130,
    })
    act(s, i, 0)
  }
  let paired = false
  for (let i = 0; i < 850 && !s.ledger.reply; i++) {
    tick(s, 0.1)
    if (!paired && s.staff.hands.every((c) => c?.label)) {
      paired = true
      s = reload(s)
    }
  }
  assert.ok(paired)
  assert.equal(s.served, 5)
  assert.equal(s.ice.bin, 8)
  assert.equal(s.ledger.groups[4].bags, 2)
  assert.deepEqual(s.book.departures.at(-1).caps.filter(Boolean), [
    { n: 5, ice: false },
  ])
  assert.equal(s.ledger.flows.售茶, 3500)
  assert.equal(s.book.office.qty, 30)
})

test('五杯四冰按签补斗，读档后末杯只舀一格，去冰单保留空杯口', () => {
  for (const bucket of [false, true]) {
    let s = department()
    open(s)
    s.money = 30
    for (let i = 8; i < 13; i++) {
      s.hands[0] = { fruit: true, hits: 4, tea: 300 }
      act(s, '标签机', 0)
      act(s, i, 0)
    }
    s.ice.bin = 4
    act(s, '冰斗', 1)
    if (bucket) act(s, '制冰机', 0)
    const fill = bucket ? '桶内装冰' : '加冰'
    assert.match(guide(s)[1], /装冰斗.*4 份冰/)
    for (let i = 8; i < 11; i++) {
      act(s, '单格' + fill, 1)
      assert.equal(guide(s)[0], i)
      act(s, i, 1)
    }
    s = reload(s)
    if (!bucket) s.ice.bin = 5
    assert.match(guide(s)[1], /Shift.*舀一格.*1 份冰/)
    act(s, '单格' + fill, 1)
    assert.equal(guide(s)[0], 11)
    act(s, 11, 1)
    assert.ok(!s.slots[12].ice)
    assert.doesNotMatch(guide(s)[1], /按签加冰|舀一格/)
    assert.equal(s.hands[1].count, 0)
  }
})
