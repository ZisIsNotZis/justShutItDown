import { liveAccount, showLiveAccount } from '../../src/live-account.js'
import { barShop, finishFestival } from '../../tools/bar-fixture.mjs'
import { station } from '../../tools/sim/simulate-pump.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { relayWeek } from '../../tools/sim/simulate-relay-week.mjs'
import { handoffRow } from '../../src/staff.js'
import { cup } from '../../src/prep.js'
import { relayAssignment } from '../../src/roster.js'
function batch(withPress = true) {
  const s = fresh()
  s.money = 300
  if (withPress)
    for (const id of ['摇茶机', '装压盖', '改装封膜']) act(s, id, 0)
  for (const id of ['请店员', '接单开关', '接单开关']) act(s, id, 0)
  for (let i = 0; i < 4; i++) act(s, '接杯区域', 0)
  Object.assign(s.book.queue[0], {
    drink: 'latte',
    sugar: 1,
    ice: false,
    qty: 3,
    left: 3,
  })
  s.printer.roll = []
  if (withPress)
    for (const bin of ['左盖仓', '右盖仓']) {
      act(s, '压盖开关', 1)
      act(s, bin, 1)
    }
  for (const [index, pad] of [3, 4, 9].entries()) {
    s.hands[0] = {
      ...cup(),
      tea: 220,
      sugar: 1,
      milk: 130,
      until: 130,
      label: {
        id: 1,
        qty: 3,
        n: index + 1,
        drink: 'latte',
        sugar: 1,
        ice: false,
      },
    }
    act(s, pad, 0)
  }
  return s
}
function until(s, fn) {
  for (let i = 0; i < 320 && !fn(); i++) tick(s, 0.1)
  assert.ok(fn(), JSON.stringify([s.staff, s.shaker, s.served]))
}
test('原四档保持顺序，压盖头解锁左排与双头，两臂忙时刷新也不碰玩家中排', () => {
  assert.equal(batch(false).staff.assignment, 0)
  let s = batch()
  assert.equal(s.staff.assignment, relayAssignment)
  assert.deepEqual(
    handoffRow(s, { admin: true, drink: 'melon', qty: 5 }),
    [3, 4, 5, 6, 7, 11, 12],
  )
  until(s, () => s.staff.hands.every((c) => c?.label))
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 20)
  assert.equal(s.served, 2)
  assert.equal(s.ledger.filmCups, 2)
  assert.equal(s.slots[9].label.n, 3)
  act(s, '接杯区域', 0)
  tick(s, 12)
  assert.equal(s.served, 3)
  assert.equal(s.ledger.errors, 0)
})
test('玩家抢走一杯，压盖暂停时阿满手工封杯，暂停派工后已拿在手里的仍会交付', () => {
  const s = batch()
  act(s, '压盖开关', 0)
  act(s, 4, 0)
  assert.ok(s.shaker.feed.paused)
  until(s, () => s.staff.hands.some((c) => c?.label))
  act(s, '请店员', 1)
  tick(s, 15)
  assert.equal(s.served, 1)
  assert.equal(s.staff.active, false)
  assert.equal(s.shaker.feed.finished, 0)
  assert.equal(s.hands[0].label.n, 2)
})
test('员工正上机碰到玩家占位，只用剩下的空头，不替换玩家的杯', () => {
  const s = batch()
  until(s, () => s.staff.task === '上压盖机')
  s.hands[0] = cup()
  act(s, 11, 0)
  tick(s, 22)
  assert.equal(s.served, 2)
  assert.deepEqual(s.slots[11], cup())
  assert.equal(s.ledger.errors, 0)
})
test('七日实际备料，开门预收、购置设备、跨排上机、打包与收班重聘', () => {
  const results = relayWeek(true)
  const [sixth, hand, carry, staff] = results
  const html = readFileSync(
    new URL('../../dashboard.html', import.meta.url),
    'utf8',
  )
  const data = html.match(
    /<script id="week-data" type="application\/json">(.*?)<\/script>/,
  )[1]
  assert.deepEqual(
    JSON.parse(data),
    results
      .slice(1)
      .map(({ route, equipment, walked, staff, seconds, cash }) => ({
        route,
        equipment,
        walked,
        staff,
        seconds,
        cash,
      })),
  )
  assert.equal(sixth.day, 6)
  assert.equal(staff.day, 7)
  assert.equal(staff.cash, carry.cash)
  assert.ok(staff.walked < carry.walked)
  assert.ok(hand.cash > staff.cash)
})
test('同单温茶手扣、冷奶茶封膜，留给玩家的一杯不动', () => {
  const s = batch()
  const tea = s.slots[3]
  Object.assign(tea, { tea: 380, milk: 0, sugar: 0, coolAt: 80 })
  Object.assign(tea.label, { drink: 'warm', sugar: 0 })
  s.book.queue[0].items = [3, 4, 9].map((i) => ({ ...s.slots[i].label }))
  tick(s, 25)
  assert.equal(s.served, 2)
  assert.equal(s.ledger.filmCups, 1)
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.slots[9].label.n, 3)
})
test('拿齐两杯时改派右排，先完成手上两杯再接右排', () => {
  const s = batch()
  until(s, () => s.staff.hands.every((c) => c?.label))
  act(s, '接杯区域', 0)
  tick(s, 30)
  assert.equal(s.served, 3)
  assert.equal(s.ledger.errors, 0)
})
test('动线屏把上机路程归到双头封杯', () => {
  const s = batch()
  s.money = 100
  act(s, '动线屏', 0)
  tick(s, 20)
  assert.equal(s.monitor.current.stations.封杯, '双头')
  assert.ok(s.monitor.current.distances[2] > 0)
})

function linked(tea = 1500) {
  const s = station(tea)
  s.money = 500
  for (const id of [
    '摇茶机',
    '装压盖',
    '请店员',
    '接单开关',
    '接单开关',
    ...Array(4).fill('接杯区域'),
  ])
    act(s, id, 0)
  const o = s.book.queue[0]
  Object.assign(o, { qty: 5, left: 5, drink: 'melon', ice: true, sugar: 0 })
  s.printer.roll = []
  for (let i = 3; i < 8; i++)
    s.slots[i].label = {
      qty: 5,
      n: i - 2,
      id: o.id,
      drink: 'melon',
      ice: true,
      sugar: 0,
    }
  act(s, '联动泵', 0)
  act(s, '联动泵', 0)
  return s
}
test('空手迎泵，到位不抢锁，第二杯停泵后仍交出第一杯', () => {
  let s = linked()
  tick(s, 1)
  assert.equal(s.staff.task, '等联动泵')
  assert.ok(s.staff.walked > 0)
  assert.deepEqual(s.staff.hands, [null, null])
  until(s, () => s.staff.task === '等联动泵' && s.staff.hands[1]?.label)
  assert.equal(s.staff.target, 4)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 0.2)
  assert.equal(s.staff.hands[0], null)
  assert.ok(s.slots[4].tea < 300)
  act(s, '联动泵', 0)
  tick(s, 18)
  assert.equal(s.served, 1)
  assert.equal(s.slots[4].label.n, 2)
  assert.equal(s.ledger.errors, 0)
})
test('缺茶、脏杯和右排分工不预走，玩家拿走后重新判断', () => {
  for (const mode of ['缺茶', '脏杯', '右排', '拿走']) {
    const s = linked(mode === '缺茶' ? 100 : 1500)
    if (mode === '脏杯') s.slots[3].tainted = true
    if (mode === '右排') act(s, '接杯区域', 0)
    if (mode === '拿走') {
      tick(s, 0.11)
      assert.equal(s.staff.task, '等联动泵')
      act(s, 3, 0)
      assert.ok(s.hands[0])
    }
    tick(s, 0.1)
    assert.notEqual(s.staff.task, '等联动泵', mode)
  }
})

test('绿垫一杯手扣，拿到第二杯再走双头，接杯后读档保持路线', () => {
  for (const pair of [false, true]) {
    let s = batch()
    act(s, '阀旁接杯', 0)
    act(s, 3, 0)
    act(s, 2, 0)
    if (!pair) act(s, 4, 0)
    until(s, () => s.staff.hands.some((c) => c?.label))
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 25)
    assert.equal(s.served, pair ? 2 : 1)
    assert.equal(s.shaker.feed.film.used, pair ? 2 : 0)
    assert.equal(s.staff.tapSolo, undefined)
    assert.equal(s.ledger.errors, 0)
  }
})

test('校庆百杯从烧水到打烊，双头兼接绿垫不拖慢单杯流，也不白花膜', () => {
  const base = barShop()
  const run = (relay, leftEvery = 0) => {
    const { end, work, s } = finishFestival(base, relay, leftEvery, (shop) => {
      const near = leftEvery ? 100 - 100 / leftEvery : 100
      assert.equal(shop.staff.nearPickups ?? 0, near)
      const work = shop.ledger.motion.work
      const pressed = work.rows[11]?.actions ?? 0
      assert.equal(pressed, shop.shaker.feed.film.used)
      assert.equal(pressed + (work.rows[10]?.actions ?? 0), 100)
      assert.deepEqual(shop.monitor.current.work, work)
      const rows = []
      const log = (k, v) => rows.push(k + ' ' + v)
      showLiveAccount(liveAccount(shop), log, log)
      assert.ok(rows.includes('工牌 · 手扣 / 送压次数 ' + (100 - pressed) + ' / ' + pressed))
      if (pressed) assert.ok(rows.some((line) => line.startsWith('机座接杯 ')))
      const group = Object.values(shop.ledger.groups)[0]
      assert.equal(group.paid, 100)
      // Early handoff may send a partial bag to protect older cups.
      assert.ok(group.bags === 25 || (leftEvery && group.bags === 26))
      if (leftEvery) assert.ok(shop.shaker.feed.film.used > 0)
      else assert.equal(shop.shaker.feed.film.used, 0)
    })
    assert.equal(s.served, 100)
    assert.equal(s.history[0].errors + s.history[0].missed, 0)
    assert.equal(s.history[0].filmRolls, 4)
    assert.deepEqual(s.history[0].motion.work, s.monitor.current.work)
    return { end, walk: work.walked, staff: s.monitor.current.metres }
  }
  const manual = run(false)
  const relay = run(true)
  assert.ok(relay.end <= manual.end + 1)
  assert.ok(relay.walk <= manual.walk + 1)
  assert.ok(relay.staff <= manual.staff + 1)
  const left = run(true, 1)
  const mixed = run(true, 4)
  assert.ok(mixed.staff < left.staff)
  assert.ok(mixed.end < left.end)
})
