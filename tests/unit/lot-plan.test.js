import { citrusIntent } from '../../src/citrus-prep.js'
import { room, command } from '../../src/coop.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { cup, tipFruit } from '../../src/prep.js'
import { fruitShortfall, lemonShortfall } from '../../src/staff-fruit.js'
import { teaDemandMl } from '../../src/tea-plan.js'
import { fruitHint, withdrawalStamp } from '../../src/lot-plan.js'
import { teaJob } from '../../src/staff-tea.js'

function service(drink = 'melon') {
  const s = fresh()
  s.money = 300
  const o = { id: 3, qty: 1, left: 1, drink, pickupAt: 60, due: 200 }
  s.book.queue = [o, { id: 4, qty: 1, left: 1, drink, due: 120 }]
  s.hands = s.book.queue.map((t) => ({ ...cup(), label: { ...t, n: 1 } }))
  return s
}
for (const source of ['台面', '瓜盆', '接瓜盒', '柠檬片']) {
  test(source + '先做晚单，留临期给散客，核单到点也不能用', () => {
    const lemon = source === '柠檬片'
    let s = service(lemon ? 'lemon' : 'melon')
    const dates = [63, 90, 120]
    const held = source === '瓜盆' || source === '接瓜盒'
    if (held) {
      s.slots[3] = s.hands[0]
      s.hands[0] = {
        tool: '瓜盆',
        count: 3,
        dates,
        catchTray: source === '接瓜盒',
      }
    } else if (lemon)
      s.citrus = { ready: dates.map((until) => ({ until, n: 7, day: s.day })) }
    else {
      s.fruitDates = dates
      s.melon = 3
    }
    const current = () =>
      held
        ? s.hands[0].dates
        : lemon
          ? s.citrus.ready.map((b) => b.until)
          : s.fruitDates
    const late = () => (held ? s.slots[3] : s.hands[0])
    const put = (h) =>
      held
        ? tipFruit(s, 0, h ? s.hands[1] : late(), h ? '手中' : 3)
        : act(s, lemon ? '柠檬片' : '加瓜', h)
    assert.match(fruitHint(s, late(), current()), /临期/)
    put(0)
    assert.equal(late().until, 90)
    assert.deepEqual(current(), [63, 120])
    s = restore(JSON.parse(JSON.stringify(s)))
    put(1)
    assert.equal(s.hands[1].until, 63)
    assert.deepEqual(current(), [120])
  })
}
test('两单同需一份，临期两份只能抵早客，签杯不能跨单顶替', () => {
  for (const kind of ['lemon', 'melon']) {
    const s = service(kind)
    const short = kind === 'lemon' ? lemonShortfall : fruitShortfall
    s.fruitDates = [50, 63]
    s.melon = 2
    s.citrus = {
      ready: s.fruitDates.map((until) => ({ until, day: s.day, n: 7 })),
    }
    assert.equal(short(s), 1)
    s.book.queue.reverse()
    assert.equal(short(s), 1)
    s.hands[0][kind === 'melon' ? 'fruit' : 'lemon'] = true
    s.hands[0].until = 63
    assert.equal(short(s), 1)
    s.hands[0].until = 64
    assert.equal(short(s), 0)
  }
})
test('太早不领瓜，临近预约才洗切，避免旧料顶替', () => {
  const s = service()
  s.hands = [null, null]
  s.book.queue.pop()
  s.book.queue[0].pickupAt = 280
  s.book.queue[0].due = 390
  s.melon = 1
  s.fruitDates = [180]
  act(s, '请备料员', 0)
  tick(s, 30)
  assert.equal(s.supply.stock, 2)
  tick(s, 40)
  assert.equal(s.supply.stock, 1)
  assert.equal(s.melon, 6)
})
test('签杯和散茶各按核单时限扣除，主桶不够时小禾先取干包', () => {
  const s = service()
  s.hands[0].tea = 300
  s.hands[0].until = 63
  assert.equal(teaDemandMl(s), 300)
  s.hands[0].until = 64
  assert.equal(teaDemandMl(s), 0)
  s.hands = [null, null]
  s.prepPage = true
  s.tea = 600
  s.teaDate = 63
  s.boiler.on = true
  s.loader = {}
  const w = {
    active: true,
    teaDuty: true,
    teaQueue: true,
    hands: [null, null],
    dirty: [false, false],
  }
  assert.equal(teaJob(s, w)?.[0], '取干茶')
  s.teaDate = 64
  assert.equal(teaJob(s, w), undefined)
})

test('两席共用一盘，早晚两单先后互换也各取一份', () => {
  for (const first of [0, 1]) {
    const s = room(service())
    s.positions = [
      { x: -2.4, z: 1.1, yaw: 0 },
      { x: -1.4, z: 1.1, yaw: 0 },
    ]
    s.partner.hands[0] = s.hands[1]
    s.hands[1] = null
    s.melon = 2
    s.fruitDates = [20, 80]
    for (const seat of [first, 1 - first]) {
      assert.match(command(s, seat, { id: '加瓜', h: 0 }), /鲜瓜一份/)
      assert.equal(s.clean.scoopUntil, seat === 0 && first === 0 ? 80 : 20)
    }
    assert.equal(s.hands[0].until, 80)
    assert.equal(s.partner.hands[0].until, 20)
    assert.equal(s.melon, 0)
    assert.deepEqual(s.fruitDates, [])
  }
})

test('十份都赶不上核单，店主只撤一份，小禾补到上限就停，留出一格再续切', () => {
  for (const motor of [false, true]) {
    let s = service()
    s.book.queue.pop()
    s.hands[1] = null
    s.melon = 10
    s.fruitDates = Array(10).fill(50)
    if (motor) act(s, '切配机', 1)
    act(s, '请备料员', 1)
    tick(s, 2)
    assert.equal(s.melon, 10)
    assert.equal(s.supply.stock, 2)
    assert.match(act(s, '撤临期瓜', 1), /撤瓜 1 份/)
    assert.equal(s.ledger.wasteFruit, 1)
    assert.equal(s.ledger.earlyFruitWaste, 1)
    assert.equal(s.melon, 9)
    tick(s, 18)
    assert.equal(s.melon, 10, JSON.stringify(s.prepper))
    assert.equal(s.prep.board.cuts, 3)
    assert.equal(s.supply.stock, 1)
    s = restore(JSON.parse(JSON.stringify(s)))
    const until = s.fruitDates[9]
    assert.ok(until > 63)
    act(s, '加瓜', 0)
    assert.equal(s.hands[0].until, until)
    assert.deepEqual(s.fruitDates, Array(9).fill(50))
    tick(s, 2)
    assert.equal(s.melon, 10)
    assert.equal(s.prep.board.cuts, 4)
    assert.equal(s.ledger.wasteFruit, 1)
  }
})
test('搭档已腾位或贴签变动，迟到的撤瓜指令不能丢下一份', () => {
  const s = room(service())
  s.hands[1] = null
  s.melon = 10
  s.fruitDates = Array(10).fill(50)
  s.positions[0].x = -2
  const packet = { id: '撤临期瓜', h: 1, fruitLot: withdrawalStamp(s, 1) }
  const label = s.hands[0].label
  delete s.hands[0].label
  assert.match(command(s, 0, packet), /已换/)
  s.hands[0].label = label
  assert.match(command(s, 0, packet), /撤瓜 1 份/)
  assert.match(command(s, 0, packet), /已换/)
  assert.equal(s.melon, 9)
})
test('满盘旧柠檬只在主动急拆时付费，保留自切给散客，若已补新片则不买', () => {
  for (const fresh of [true, false]) {
    const s = service('lemon')
    s.citrus = {
      ready: [30, 40, 50].map((until) => ({ day: s.day, n: 7, until })),
    }
    assert.equal(citrusIntent(s, false, 0), '只夹自切')
    assert.equal(citrusIntent(s, true, 1), '只夹自切')
    const id = citrusIntent(s, true, 0)
    assert.equal(id, '急拆柠檬')
    if (fresh) s.citrus.ready[2].until = 80
    act(s, id, 0)
    assert.equal(s.hands[0].until, fresh ? 80 : 240)
    assert.equal(s.ledger.flows.柠檬片, fresh ? undefined : -120)
    assert.equal(s.citrus.ready.length, fresh ? 2 : 3)
    act(s, '柠檬片', 1)
    assert.equal(s.hands[1].until, 30)
  }
})

test('团单选瓜给暴锤、接茶和核袋留时间，只剩首批时仍可抢先手递', () => {
  for (const [tea, dates, until] of [
    [0, [7, 150], 150],
    [0, [7], 7],
    [300, [7, 150], 7],
    [0, [8, 150], 8],
  ]) {
    const s = fresh()
    const o = { id: 12, admin: true, qty: 100, left: 87, drink: 'melon', due: 900 }
    s.book.queue = [o]
    s.hands[0] = { ...cup(), tea, label: { ...o, n: 14 } }
    s.fruitDates = [...dates]
    s.melon = dates.length
    const hint = fruitHint(s, s.hands[0], s.fruitDates)
    assert.equal(!!hint, until !== dates[0])
    act(s, '加瓜', 0)
    assert.equal(s.hands[0].until, until)
    assert.equal(s.melon, dates.length - 1)
    assert.equal(s.fruitDates.length, s.melon)
  }
})
