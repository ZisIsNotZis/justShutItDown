import { act, tick, restore, fresh } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { request, asking } from '../../src/guests.js'
import { clipId, printTime } from '../../src/labels.js'
import { prepDemand } from '../../src/prep-screen.js'
import test from 'node:test'
import assert from 'node:assert/strict'
function visit() {
  const s = fresh()
  s.book.seed = 0
  for (const id of ['下架melon', '下架foam', '接单开关']) act(s, id, 0)
  tick(s, 82)
  act(s, '接单开关', 0)
  assert.match(request(s, s.book.queue[0]), /改去冰/)
  return s
}
test('窗口确认重印同号，取餐时间和价格不变，按去冰交付，熟客记住实际口味', () => {
  let s = visit()
  const { id, due } = s.book.queue[0]
  const old = clipId(s.printer.roll[0])
  assert.equal(prepDemand(s).ice, 1)
  assert.match(act(s, '改冰' + id, 0), /重打/)
  assert.equal(s.printer.roll[0].at, s.time + printTime)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(s.book.queue[0].due, due)
  assert.equal(prepDemand(s).ice, 0)
  tick(s, 0.2)
  assert.match(act(s, old, 0), /有变/)
  assert.equal(s.printer.roll.length, 1)
  assert.equal(s.ledger.changedIce, 1)
  s.hands[0] = { lid: true, tea: 380, ice: false }
  act(s, clipId(s.printer.roll[0]), 0)
  act(s, '窗口', 0)
  assert.equal(s.served, 1)
  assert.match(s.book.reviews[0].reason, /改了去冰/)
  assert.equal(s.book.people.楼上会计.ice, false)
  assert.equal(s.ledger.flows.售茶, 400)
})
test('不答应仍按原签，无额外扣分；取走后放回不再临时改口', () => {
  const s = visit()
  const o = s.book.queue[0]
  act(s, '标签机', 1)
  act(s, '标签机', 1)
  assert.equal(asking(s, o), false)
  s.hands[0] = { lid: true, tea: 380, ice: true }
  act(s, '标签机', 0)
  act(s, '窗口', 0)
  assert.equal(s.served, 1)
  assert.equal(s.book.trust, 1)
  const t = visit()
  tick(t, 26)
  assert.equal(asking(t, t.book.queue[0]), false)
  assert.equal(t.printer.roll[0].ice, true)
})
test('迟到的确认不能改别人、重复打印，搭档取走后锁定旧签', () => {
  for (const take of [true, false]) {
    const s = room(visit())
    const confirm = () => command(s, 0, { id: '改冰1', h: 0 })
    assert.match(confirm(), /到窗口/)
    s.positions[0].x = 3.75
    assert.match(command(s, 0, { id: '改冰2', h: 0 }), /有变/)
    s.positions[1].x = -1.7
    if (take) command(s, 1, { id: '标签机', h: 0 })
    else assert.match(confirm(), /重打/)
    assert.match(confirm(), /有变/)
    assert.equal(s.book.queue[0].ice, take)
    assert.equal(s.printer.roll.length, take ? 0 : 1)
    assert.equal(s.ledger.changedIce ?? 0, take ? 0 : 1)
  }
})

import { beforeOpening } from '../../tools/warm-boba-fixture.mjs'
import { measure } from '../../src/counter-dose.js'
import { quickReference } from '../../src/handbook.js'
import { windowHint } from '../../src/guests.js'

function milkVisit(seed) {
  const s = beforeOpening()
  s.book.seed = seed
  act(s, '接单开关', 0)
  tick(s, 27)
  for (const id of ['接单开关', '取杯', '标签机']) act(s, id, 0)
  act(s, '鲜奶', 1)
  act(s, '鲜奶', 0)
  return s
}

test('已压一泵改半糖，保留原杯原料和时限，读档后不重打不重复给糖', () => {
  let s = milkVisit(15)
  act(s, '糖泵', 0)
  const c = s.hands[0],
    o = s.book.queue[0]
  assert.match(windowHint(s), /改半糖/)
  const before = structuredClone(c),
    due = o.due
  assert.match(act(s, '改糖1', 0), /腾空/)
  assert.match(act(s, '改糖1', 1), /半糖/)
  assert.deepEqual(c, {
    ...before,
    label: { ...before.label, sugar: 1, amended: true },
  })
  assert.equal(o.due, due)
  s = restore(structuredClone(s))
  assert.equal(s.printer.roll.length, 0)
  assert.equal(prepDemand(s).sugar, 1)
  assert.match(quickReference(s)[0].detail, /半糖 1 泵/)
  s.syrup.reader = true
  assert.match(act(s, '读签头', 0), /糖够/)
  assert.match(act(s, '改糖1', 1), /有变/)
  assert.equal(s.ledger.changedSugar, 1)
  Object.assign(s.hands[0], { tea: 220, lid: true, shakes: 4, ice: true })
  act(s, '窗口', 0)
  assert.equal(s.served, 1)
  assert.equal(s.book.people.一中小周.sugar, 1)
  assert.match(s.book.reviews[0].reason, /半糖/)
})
test('糖浆已在出料不能抽回，超过目标后按原单，保留糖泵扣量', () => {
  const s = milkVisit(13)
  assert.match(windowHint(s), /不另加糖/)
  measure(s, '糖泵', s.hands[0])
  assert.match(act(s, '改糖1', 1), /有变/)
  tick(s, 1)
  assert.equal(s.hands[0].sugar, 1)
  assert.match(act(s, '改糖1', 1), /有变/)
  assert.equal(s.book.queue[0].sugar, 1)
  assert.equal(s.hands[0].label.sugar, 1)
})
test('只能改自己带到窗口的杯签，搭档不能隔空改，原签退回仍为零泵', () => {
  const s = room(milkVisit(13))
  const confirm = (seat) => command(s, seat, { id: '改糖1', h: 1 })
  assert.match(confirm(0), /到窗口/)
  for (const p of s.positions) p.x = 3.75
  assert.match(confirm(1), /有变/)
  assert.match(confirm(0), /不另加糖/)
  act(s, '标签机', 0)
  tick(s, 1)
  assert.equal(s.printer.roll[0].sugar, 0)
  assert.equal(s.printer.roll[0].amended, true)
})
test('先接奶再排糖浆，出料途中不改签，照全糖交杯不记拒绝', () => {
  const s = milkVisit(15)
  const c = s.hands[0]
  s.syrup.reader = true
  const stock = s.syrup.left
  measure(s, '读签头', c)
  assert.equal(s.syrup.left, stock - 2)
  assert.match(act(s, '改糖1', 1), /有变/)
  tick(s, 1)
  assert.equal(c.sugar, 2)
  assert.doesNotMatch(windowHint(s), /改半糖/)
  Object.assign(c, { tea: 220, lid: true, shakes: 4, ice: true })
  act(s, '窗口', 0)
  assert.equal(s.served, 1)
  assert.equal(s.book.people.一中小周.sugar, 2)
  assert.equal(s.book.reviews[0].kind, '好评')
  assert.equal(s.ledger.changedSugar, undefined)
})
