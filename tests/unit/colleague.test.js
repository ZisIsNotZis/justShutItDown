import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { earned, open, next, serve } from '../../tools/sim/simulate-office.mjs'
import { wantsExtra, windowHint } from '../../src/guests.js'
import { visibleOffer } from '../../src/office.js'
import { prepDemand } from '../../src/prep-screen.js'
import { guide } from '../../src/guide.js'
function second() {
  const s = earned(1)
  open(s)
  return s
}
function cup(s, h, ice) {
  s.hands[h] = { tea: 300, fruit: true, hits: 4, ice, lid: true }
  act(s, ice ? '选签2/1' : '选签2/2', h)
}
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
test('接同事的去冰杯只添新签，先交第二杯，读档后按原签交第一杯，只算一次复购', () => {
  let s = second()
  const due = s.book.queue[0].due
  cup(s, 0, true)
  const first = s.hands[0].label
  assert.match(windowHint(s), /同事/)
  assert.match(act(s, '加杯2', 0), /空手/)
  act(s, '限售melon', 1)
  assert.match(act(s, '加杯2', 1), /原签/)
  assert.equal(s.book.remaining.melon, 0)
  assert.equal(s.hands[0].label, first)
  assert.deepEqual(
    s.printer.roll.map((l) => [l.n, l.ice]),
    [[2, false]],
  )
  assert.equal(s.book.queue[0].due, due)
  assert.equal(prepDemand(s).tea, 600)
  assert.equal(prepDemand(s).ice, 1)
  tick(s, 0.2)
  cup(s, 1, false)
  act(s, '窗口', 1)
  assert.match(windowHint(s), /还差我的正常冰/)
  s = reload(s)
  assert.equal(s.ledger.flows.售茶, 700)
  assert.equal(s.book.visits, 1)
  assert.equal(s.book.queue[0].firstCarry.label.n, 2)
  assert.equal(prepDemand(s).ice, 1)
  assert.equal(guide(s)[0], '窗口')
  act(s, '窗口', 0)
  assert.equal(s.ledger.flows.售茶, 1400)
  assert.equal(s.book.visits, 2)
  assert.equal(s.book.contracts, 0)
  assert.equal(s.book.office.qty, 1)
  assert.equal(s.book.departures.at(-1).firstCarry.label.n, 2)
  assert.deepEqual(s.book.departures.at(-1).label, first)
  next(s)
  open(s)
  serve(s)
  assert.equal(visibleOffer(s).qty, 5)
})
test('加杯只能现场确认一次，联机重发、售罄、下架、限流、请求过期不加量', () => {
  const s = room(second())
  const reply = (seat) => command(s, seat, { id: '加杯2', h: 0 })
  assert.match(reply(1), /到窗口/)
  s.positions[1].x = 3.34
  s.positions[0].x = 4.16
  s.book.remaining = { melon: 0 }
  assert.match(reply(1), /有变/)
  s.book.remaining.melon = 1
  s.book.off = { melon: true }
  assert.match(reply(0), /有变/)
  s.book.off = {}
  s.book.limit = 1
  assert.match(reply(1), /有变/)
  s.book.limit = 2
  assert.match(reply(1), /去冰/)
  assert.match(reply(0), /有变/)
  assert.equal(s.printer.roll.length, 2)
  const t = second()
  tick(t, 29)
  assert.match(act(t, '加杯2', 0), /有变/)
  serve(t)
  assert.equal(t.book.visits, 2)
  assert.equal(t.ledger.flows.售茶, 700)
})
test('只收原杯后加单超时，保留已付款并撤去余签，不记第二次满意', () => {
  const s = second()
  act(s, '加杯2', 0)
  tick(s, 0.2)
  cup(s, 0, true)
  act(s, '窗口', 0)
  tick(s, 180)
  assert.equal(s.ledger.flows.售茶, 700)
  assert.equal(s.ledger.missed, 1)
  assert.equal(s.ledger.reply.paid, 1)
  assert.equal(s.printer.roll.length, 0)
  assert.equal(s.book.visits, 1)
  next(s)
  open(s)
  assert.equal(wantsExtra(s, s.book.queue[0]), false)
})
test('去冰杯装错冰，小叶退回错杯，原杯不退，补做后不算团单', () => {
  const s = second()
  act(s, '加杯2', 0)
  tick(s, 0.2)
  cup(s, 0, true)
  act(s, '窗口', 0)
  cup(s, 1, false)
  s.hands[1].ice = true
  assert.match(act(s, '窗口', 1), /退杯/)
  act(s, '倒掉', 1)
  act(s, '清洗站', 1)
  tick(s, 0.2)
  cup(s, 1, false)
  act(s, '窗口', 1)
  assert.equal(s.ledger.flows.售茶, 1400)
  assert.equal(s.ledger.reply.outcome, '退过杯')
  assert.equal(s.book.visits, 1)
  assert.equal(s.book.contracts, 0)
})
test('从空茶桶跟完正常冰和去冰两杯，各自锤瓜、接茶、封盖，只加一次冰', () => {
  const s = second()
  act(s, '加杯2', 0)
  const actions = []
  const before = s.ice.reserve
  for (let i = 0; i < 200 && s.book.queue.length; i++) {
    const [id, text] = guide(s)
    if (/等绿灯|等三格|盯住|浸泡中|冲洗中|等珍珠/.test(text)) {
      tick(s, 0.12)
      continue
    }
    act(s, id, text.includes('右键') ? 1 : 0)
    actions.push(id)
    tick(s, 0.3)
  }
  assert.equal(s.served, 2)
  assert.equal(before - s.ice.reserve, 1)
  assert.equal(s.ledger.flows.售茶, 1400)
  for (const [key, n] of Object.entries({
    暴锤: 8,
    茶阀: 4,
    制冰机: 1,
    封杯: 2,
    窗口: 2,
  }))
    assert.equal(actions.filter((id) => id === key).length, n, key)
})
