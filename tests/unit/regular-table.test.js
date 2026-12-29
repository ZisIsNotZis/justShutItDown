import { collectionClock, waitDeadline } from '../../src/wait-deadline.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, restore, tick } from '../../src/shop.js'
import { serveBags, tableMorning } from '../../tools/sim/simulate-table.mjs'
import {
  finishTable,
  keepRegular,
  tableGuests,
  tableSlips,
  tableEvent,
} from '../../src/regular-table.js'
import { description, recipe } from '../../src/drinks.js'
import { closeReply } from '../../src/close-call.js'
import { trackPlaces } from '../../src/occupancy.js'
import { hostOverflow, openingSchedule } from '../../src/orders.js'

const opening = tableMorning()
const copy = (s = opening) => restore(JSON.parse(JSON.stringify(s)))
const invite = (s, h = 0) => act(s, '街坊作证', h)
test('第十三天点匾，照两位街坊各自两天的回头票分袋，不重用挂匾酒', () => {
  let s = copy()
  assert.equal(s.day, 13)
  assert.match(invite(s), /8 杯/)
  const booked = structuredClone(s.book.host)
  assert.deepEqual(
    booked.guests.map((g) => g.ids),
    [
      [19, 21],
      [20, 22],
    ],
  )
  assert.equal(booked.party.length, 8)
  assert.match(invite(s, 1), /再约/)
  assert.equal(s.book.host, undefined)
  invite(s)
  s = copy(s)
  assert.deepEqual(s.book.host, booked)
  const done = serveBags(s, (mid, bag) => {
    if (bag === 2) return
    const o = mid.book.queue[0]
    assert.equal(o.event, tableEvent)
    const lines = tableSlips(o, o.items, description)
    assert.equal(lines.length, 1)
    assert.match(lines[0], /跑团老秦.*11、12天\n5号 .*8号 /)
    const expired = copy(mid)
    tick(expired, o.due - mid.time + 1)
    assert.equal(expired.ledger.table.paid, 4)
    assert.equal(expired.ledger.table.good, false)
    assert.deepEqual(
      expired.ledger.table.guests.map((g) => g.cents),
      [1600, 0],
    )
    assert.equal(expired.ledger.missed, 4)
    assert.equal(expired.calls.table, undefined)
    assert.equal(expired.ledger.flows.售茶, 1600)
  })
  assert.equal(done.calls.table.count, 1)
  assert.equal(done.calls.table.paid, 8)
  assert.equal(done.history[0].flows.售茶, 5200)
  assert.deepEqual(
    done.calls.table.guests.map((g) => g.cents),
    [1600, 3600],
  )
  assert.equal(done.calls.plaque.served.day, 10)
  assert.match(closeReply(done, 3)[2], /实收 8 杯/)
  act(done, '次日', 0)
  assert.match(invite(done), /0\/2/)
  assert.equal(done.book.host, undefined)
  assert.equal(copy(done).calls.table.count, 1)
})
test('下架未出单，开门后不再挂着预约，牌面状态过期不能撤掉新约', () => {
  const s = copy()
  const places = trackPlaces()
  const data = { id: '街坊作证', h: 1, revision: places.snapshot(s).街坊作证 }
  invite(s)
  assert.match(
    places.apply(s, data, 1, () => invite(s, 1)),
    /状态已变/,
  )
  act(s, '下架latte', 0)
  act(s, '接单开关', 0)
  assert.match(s.ledger.hostMissed, /街坊拼桌.*鲜奶茶/)
  assert.ok(!s.book.host)
  assert.ok(!s.book.queue.some((o) => o.event === tableEvent))
  assert.equal(s.calls.table, undefined)
})
test('七天窗口按天去重，差评重攒，最多四户，保留实际糖冰和双珠', () => {
  const s = copy()
  const o = {
    guest: '小区保安',
    id: 99,
    drink: 'boba',
    ice: false,
    sugar: 2,
    extraPearls: true,
  }
  keepRegular(s, { ...o, admin: true }, true)
  keepRegular(s, { ...o, event: '交班' }, true)
  assert.equal(s.ledger.regulars, undefined)
  keepRegular(s, o, true)
  keepRegular(s, { ...o, id: 100 }, true)
  assert.equal(s.ledger.regulars.小区保安.id, 100)
  const [b, a] = s.history
  Object.assign(b.regulars, s.ledger.regulars, {
    一中小周: a.regulars.一中小周,
  })
  assert.match(invite(s), /12 杯/)
  invite(s, 1)
  a.regulars.小区保安 = { ...s.ledger.regulars.小区保安, id: 90 }
  assert.match(invite(s), /16 杯/)
  act(s, '上架boba', 0)
  act(s, '上架foam', 0)
  const booking = openingSchedule(s, 0).find((e) => e.p.event === tableEvent)
  assert.equal(booking.qty, 16)
  assert.equal(booking.due - booking.wait, 420)
  assert.equal(
    booking.flavours.filter((l) => l.extraPearls && !l.ice && l.sugar === 2)
      .length,
    4,
  )
  invite(s, 1)
  b.regulars.小区保安.good = false
  assert.ok(!tableGuests(s).some((g) => g.guest === '小区保安'))
  s.day = a.day + 7
  assert.match(invite(s), /12 杯/)
  invite(s, 1)
  s.day++
  assert.match(invite(s), /0\/2/)
})

test('拼桌预览不改小叶的询单，下架西瓜后五个位都能给预订', () => {
  const s = copy()
  invite(s)
  s.book.office = { qty: 30, take: 30, from: 80 }
  for (const name of ['小区保安', '一中小周', '楼上会计', '跑团老秦']) {
    s.book.people[name] = {
      drink: 'jasmine',
      ice: false,
      sugar: 0,
      back: s.day,
      reservedFrom: 33,
    }
  }
  assert.ok(s.book.off.melon)
  const snapshot = structuredClone(s)
  assert.equal(hostOverflow(s), false)
  assert.deepEqual(s, snapshot)
  const full = copy(s)
  act(full, '上架melon', 0)
  assert.equal(hostOverflow(full), true)
  assert.equal(full.ledger.office, undefined)
  act(full, '接单开关', 0)
  assert.match(full.ledger.hostMissed, /预订已满/)
  assert.equal(full.ledger.office.take, 30)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue.length, 5)
  assert.equal(s.book.queue.at(-1).event, tableEvent)
  assert.equal(s.ledger.office.take, 0)
})
test('交齐仍可能久等，收银保留实收，过线后不消耗两张回头票', () => {
  const s = copy()
  invite(s)
  act(s, '接单开关', 0)
  const o = s.book.queue.find((o) => o.event === tableEvent)
  s.time = waitDeadline(o)
  assert.match(collectionClock(o, s.time), /距久等 0 秒 · 距撤单 53 秒/)
  s.time += 0.01
  assert.match(collectionClock(o, s.time), /已久等 1 秒/)
  o.left = 0
  o.items.forEach((l) => {
    l.done = true
    l.tableCents = recipe(l).price
  })
  finishTable(s, o, false)
  assert.match(s.ledger.table.quote, /迟了 1 秒/)
  assert.equal(s.ledger.table.margin, -1)
  assert.equal(s.calls.table, undefined)
  assert.equal(
    s.ledger.table.guests.reduce((n, g) => n + g.cents, 0),
    5200,
  )
  assert.equal(tableGuests(s).filter((g) => g.rows.length === 2).length, 2)
})
