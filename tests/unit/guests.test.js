import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { line, request, streetQueue, carriedOut } from '../../src/guests.js'
test('先来先排，晚来的短单先打印，窗口拒绝错递且不扣口碑', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  tick(s, 26.5)
  assert.deepEqual(
    s.book.queue.map((o) => o.id),
    [2, 1],
  )
  assert.deepEqual(
    line(s).map((o) => o.id),
    [1, 2],
  )
  s.hands[0] = { fruit: true, hits: 4, lid: true, tea: 300, ice: true }
  act(s, '标签机', 0)
  assert.match(act(s, '窗口', 0), /排头是 #1/)
  assert.equal(s.book.trust, 0)
  assert.equal(s.hands[0].label.id, 2)
  act(s, '出餐', 0)
  assert.equal(s.served, 1)
  assert.equal(line(s)[0].id, 1)
})
test('催单、超时与离店在读档和停单后仍以营业时钟为准', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 90)
  assert.match(act(s, '窗口', 1), /到我了吗/)
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(t, 45)
  assert.match(request(t, line(t)[0]), /迟到/)
  tick(t, 45)
  assert.equal(act(t, '窗口', 0), '窗口没人')
  assert.equal(t.ledger.missed, 1)
  assert.equal(t.book.departures, undefined)
})
test('团单一人排队，部分交付更新余杯，脏手不能绕行窗口', () => {
  const s = fresh()
  s.book.visits = 3
  act(s, '接单开关', 0)
  s.hands[1] = { fruit: true, hits: 4, lid: true, tea: 300, ice: true }
  tick(s, 0.25)
  act(s, '标签机', 1)
  s.clean.hands[1] = true
  assert.match(act(s, '窗口', 1), /洗手/)
  s.clean.hands[1] = false
  act(s, '窗口', 1)
  assert.equal(line(s).length, 1)
  assert.match(act(s, '窗口', 0), /还差4杯/)
  assert.equal(s.book.departures, undefined)
})
test('队后先到期者催单，仍是排头接杯；骑手到场才喊，预订未到不占位', () => {
  const s = fresh()
  s.time = 60
  const make = (id, due) => ({
    id,
    due,
    start: 0,
    guest: '街坊' + id,
    qty: 1,
    left: 1,
  })
  const first = make(1, 200),
    second = make(2, 90),
    rider = { ...make(3, 78), riderAt: 62 },
    booking = { ...make(4, 76), pickupAt: 70 }
  s.book.queue = [booking, rider, second, first]
  assert.deepEqual(streetQueue(s).orders, [first, second])
  assert.match(streetQueue(s).call, /#2 街坊2 · 30 秒后走/)
  s.time = 62
  assert.match(streetQueue(s).text, /#1 街坊1/)
  assert.match(streetQueue(s).call, /骑手 #3.*16 秒/)
  s.book.waiting = { ...make(null, 150), leaveAt: 69 }
  assert.match(streetQueue(s).call, /队尾候补.*7 秒/)
  assert.deepEqual(s.book.queue, [booking, rider, second, first])
})
test('当面交付按实际成分保留短暂取杯记录，读档不重收，隔日不复用', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  tick(s, 1)
  s.hands[0] = { tea: 300, fruit: true, hits: 4, ice: true, lid: true }
  act(s, '标签机', 0)
  act(s, '窗口', 0)
  const t = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(carriedOut(t, 1).fruit, true)
  assert.equal(carriedOut(t, 1).milk, false)
  assert.equal(carriedOut({ ...t, day: 2 }, 1), undefined)
  tick(t, 3)
  assert.equal(carriedOut(t, 1), undefined)
  assert.equal(t.book.departures, undefined)
  assert.equal(t.ledger.flows.售茶, 700)
})

import {
  queuePlaces,
  helperX,
  riderPose,
  riderLead,
  approachingRider,
} from '../../src/street-path.js'
test('骑手进场与到店分开，读档保持位置，到点只排一次', () => {
  const s = fresh()
  const o = { id: 9, riderAt: 42, guest: '药房', due: 100, start: 0 }
  s.book.queue = [o]
  s.time = 42 - riderLead - 0.01
  assert.equal(approachingRider(s), undefined)
  s.time = 40
  assert.equal(approachingRider(s), o)
  assert.deepEqual(streetQueue(s).orders, [])
  const t = restore(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(
    riderPose(approachingRider(t).riderAt - t.time),
    riderPose(2),
  )
  s.time = 42
  assert.equal(approachingRider(s), undefined)
  assert.deepEqual(streetQueue(s).orders, [o])
})
test('进场到靠窗时避开整排等候位和团单接袋人', () => {
  const places = [...queuePlaces, [helperX, -1.43]]
  let last
  for (let i = 350; i >= 0; i--) {
    const p = riderPose(i / 100)
    for (const [x, z] of places) assert.ok(Math.hypot(x - p.x, z - p.z) >= 0.56)
    if (last) assert.ok(Math.hypot(last.x - p.x, last.z - p.z) <= 0.01481)
    last = p
  }
  assert.ok(
    Math.hypot(queuePlaces[0][0] - helperX, queuePlaces[0][1] + 1.43) >= 0.56,
  )
})

import { windowHint, lastReply, farewell } from '../../src/guests.js'
import { guide } from '../../src/guide.js'
test('首杯当面交到小叶手里，原签和回话随存档保留，下一位不会被遮住', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  tick(s, 1)
  s.hands[1] = { tea: 300, fruit: true, hits: 4, ice: true, lid: true }
  act(s, '标签机', 1)
  const label = { ...s.hands[1].label }
  act(s, '接单开关', 0)
  assert.equal(guide(s)[0], '窗口')
  assert.equal(guide(s, undefined, undefined, true)[0], '出餐')
  act(s, '窗口', 1)
  const t = restore(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(carriedOut(t, 1).label, label)
  assert.match(windowHint(t), /明早我还来/)
  t.book.queue.push({
    guest: '后排',
    id: 2,
    start: 1,
    due: 100,
    qty: 1,
    left: 1,
  })
  assert.match(windowHint(t), /#2 后排/)
  t.book.queue.length = 0
  tick(t, 2.41)
  assert.equal(windowHint(t), '窗口没人')
  assert.equal(t.ledger.flows.售茶, 700)
})
test('顾客回应随实际交付改变，超时、退杯和飞虫都不能预告复购', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  for (const [field, text] of [
    ['sawFlies', '飞虫'],
    ['melted', '冰呢'],
    ['rejected', '换好了'],
    ['amended', '去冰'],
  ])
    assert.ok(farewell(s, { ...o, [field]: true }).includes(text))
  s.time = o.start + 0.76 * (o.due - o.start)
  assert.match(farewell(s, o), /赶时间/)
  assert.equal(farewell(s, { ...o, qty: 5 }), undefined)
  assert.equal(lastReply(s), '')
})
