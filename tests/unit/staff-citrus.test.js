import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { lemonShortfall } from '../../src/staff-fruit.js'
import { room } from '../../src/coop.js'
import { cup } from '../../src/prep.js'
function start(n = 1, receive = true) {
  const s = fresh()
  s.money = 100
  for (const id of ['上架lemon', '收柠檬', '接单开关', '接单开关', '请备料员'])
    act(s, id, 0)
  if (receive) act(s, '店员备瓜', 1)
  Object.assign(s.book.queue[0], { drink: 'lemon', qty: n, left: n })
  return s
}
function until(s, done) {
  for (let i = 0; i < 550; i++) {
    if (done(s)) return
    tick(s, 0.1)
  }
  assert.fail(JSON.stringify(s.prepper))
}
test('整筐洗切从后门走到刀口，送筐和落刀读档，冷盘满三份等取走再续切', () => {
  let s = start(5)
  until(s, (s) => s.prepper.hands[0]?.dayWashed)
  assert.equal(s.citrusStock.place, 'hand')
  s = restore(JSON.parse(JSON.stringify(s)))
  until(s, (s) => s.citrus?.fruit?.n === 3)
  assert.equal(s.citrusStock.count, 3)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 12)
  assert.equal(s.citrus.ready.length, 3)
  assert.equal(s.citrusStock.count, 1)
  assert.equal(s.prepper.lemonLoads, 3)
  assert.ok(s.prepper.walked > 4)
  act(s, '取杯', 0)
  act(s, '柠檬片', 0)
  tick(s, 8)
  assert.equal(s.prepper.lemonLoads, 4)
  assert.equal(s.citrus.ready.length, 3)
  assert.equal(s.citrusStock, undefined)
  assert.equal(s.ledger.flows.整筐柠檬, -200)
  assert.equal(s.ledger.flows.净柠檬, undefined)
  assert.equal(s.ledger.flows.柠檬片, undefined)
  assert.equal(s.ledger.flows.工资, -2400)
  assert.equal(lemonShortfall(s), 1)
})
test('混单只扣仍有效的杯、袋和冷盘，过期、错签、已完成行不顶份数', () => {
  const s = room(start(7))
  const o = s.book.queue[0]
  o.items = Array.from({ length: 7 }, (_, i) => ({
    drink: i === 0 ? 'melon' : 'lemon',
    done: i === 6,
  }))
  const drink = (n) => ({ ...cup(), lemon: true, label: { id: o.id, n } })
  s.slots[3] = drink(1)
  s.slots[5] = { ...drink(2), until: 0 }
  s.hands[1] = drink(3)
  s.partner.hands[1] = drink(4)
  s.bays.甲 = { cups: [drink(5)] }
  s.citrus = {
    ready: [
      { day: 1, until: 60 },
      { day: 1, until: 0 },
    ],
  }
  assert.equal(lemonShortfall(s), 1)
})
test('混合西瓜和柠檬共用水池，与玩家的西瓜不抢占同一位置', () => {
  const s = start(2)
  s.book.queue[0].items = [{ drink: 'melon' }, { drink: 'lemon' }]
  tick(s, 23)
  assert.equal(s.melon, 5)
  act(s, '取瓜', 0)
  act(s, '洗瓜', 0)
  tick(s, 4)
  assert.ok(s.prep.sink)
  assert.equal(s.citrusStock.place, 'dock')
  act(s, '洗瓜', 0)
  tick(s, 12)
  assert.equal(s.prepper.fruitLoaded, 1)
  assert.equal(s.prepper.lemonLoads, 1)
  assert.equal(s.hands[0].tool, '整瓜')
})
test('没派收货时等玩家上架，玩家抢先夹现成片后不再切，班后如实统计入盘', () => {
  const s = start(2, false)
  tick(s, 30)
  assert.equal(s.citrusStock.place, 'dock')
  act(s, '收柠檬', 0)
  act(s, '洗瓜', 0)
  tick(s, 3)
  act(s, '洗瓜', 0)
  act(s, '柠檬架', 0)
  act(s, '取杯', 1)
  assert.match(act(s, '柠檬片', 1), /Shift/)
  assert.equal(s.ledger.flows.柠檬片, undefined)
  act(s, '急拆柠檬', 1)
  assert.equal(s.ledger.flows.柠檬片, -120)
  tick(s, 8)
  assert.equal(s.prepper.lemonLoads, 1)
  assert.equal(s.citrusStock.count, 3)
  s.book.queue = []
  act(s, '倒掉', 1)
  act(s, '清洗站', 1)
  act(s, '撤冰清洗', 0)
  assert.match(act(s, '撤盘冲洗', 0), /弃柠檬 1 颗/)
  for (const id of ['扎袋', '厨余桶', '清洗站']) act(s, id, 0)
  tick(s, 3.1)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  assert.equal(s.ledger.trash.lemons, 1)
  assert.equal(s.history[0]?.prepper.lemonLoads, 1)
  assert.match(s.history[0].quote, /小禾切了 1 份柠檬/)
})
test('玩家先拿走洗好的筐，暂停途中交接，撤单不多切一颗', () => {
  const s = start()
  until(s, (s) => s.citrusStock.place === 'sink' && s.time >= s.citrusStock.end)
  act(s, '洗瓜', 1)
  tick(s, 3)
  assert.equal(s.hands[1].count, 4)
  assert.equal(s.citrus, undefined)
  act(s, '柠檬架', 1)
  until(s, (s) => s.citrus?.fruit?.n === 3)
  act(s, '请备料员', 0)
  tick(s, 2)
  assert.equal(s.citrus.fruit.n, 3)
  for (let i = 0; i < 4; i++) {
    act(s, '切柠檬', 1)
    tick(s, 0.2)
  }
  act(s, '请备料员', 0)
  tick(s, 8)
  assert.equal(s.citrusStock.count, 3)
  assert.equal(s.citrus.ready.length, 1)
  assert.equal(s.prepper.lemonLoads, undefined)
  const t = start()
  until(t, (s) => s.prepper.hands[0]?.tool === '柠檬筐')
  t.book.queue = []
  tick(t, 5)
  assert.equal(t.citrusStock.place, 'dock')
  assert.equal(t.citrusStock.count, 4)
})
test('挡住切片器时不隔空扣果，挪开才走到位，最后一刀由玩家落下不算小禾产量', () => {
  const s = start()
  until(s, (s) => s.citrusStock?.place === 'rack')
  tick(s, 5, { x: -1.35, z: 0.97 })
  assert.equal(s.prepper.task, '借过一下！')
  assert.equal(s.citrusStock.count, 4)
  assert.equal(s.citrus, undefined)
  until(s, (s) => s.citrus?.fruit?.n === 6)
  tick(s, s.citrus.last + 0.2 - s.time)
  assert.equal(s.citrus.fruit?.n, 6)
  act(s, '切柠檬', 0)
  assert.equal(s.citrus.ready.length, 1)
  tick(s, 3)
  assert.equal(s.prepper.lemonLoads, undefined)
  assert.equal(s.citrusStock.count, 3)
  assert.equal(s.citrus.fruit, undefined)
})
function fifthPortion(early) {
  let s = start(5)
  until(s, (s) => s.citrus?.ready.length === 1)
  if (early) act(s, '收柠檬', 0)
  const due = s.citrusReserve?.at
  s = restore(JSON.parse(JSON.stringify(s)))
  until(s, (s) => s.citrus.ready.length === 3)
  assert.equal(s.citrusStock.count, 1)
  assert.equal(s.citrusReserve?.at, due)
  for (const h of [0, 1]) {
    act(s, '取杯', h)
    act(s, '柠檬片', h)
    assert.equal(s.hands[h].lemon, true)
    act(s, h + 3, h)
    assert.equal(s.hands[h], null)
  }
  until(s, (s) => s.citrusStock?.place !== 'rack')
  const last = s.time
  if (!early) act(s, '收柠檬', 0)
  until(s, (s) => s.prepper.lemonLoads === 5)
  assert.equal(s.citrusStock.count, 3)
  assert.equal(s.citrusStock.place, 'rack')
  assert.equal(s.citrusReserve, undefined)
  assert.equal(s.ledger.flows.整筐柠檬, -400)
  assert.equal(s.ledger.flows.净柠檬, undefined)
  assert.equal(s.ledger.flows.柠檬片, undefined)
  return { last, finish: s.time }
}
test('五杯连做，首份入盘时补货比前筐切空再订更早备齐，同价同余量', () => {
  const early = fifthPortion(true)
  const late = fifthPortion(false)
  assert.equal(early.last, late.last)
  assert.ok(early.finish < late.finish)
})
test('小禾按单启动压头，每次只切一颗，需求够了停机，不计手切产量', () => {
  const s = start(2)
  act(s, '装电切', 0)
  until(s, (s) => s.citrus?.motor)
  assert.equal(s.citrus.motor.left, 1)
  until(s, (s) => s.citrus.ready.length === 2)
  tick(s, 4)
  assert.equal(s.citrusStock.count, 2)
  assert.equal(s.prepper.lemonLoads ?? 0, 0)
  assert.equal(s.ledger.motorLoads, 2)
  assert.equal(s.ledger.prepperStarts, 2)
  assert.equal(s.citrus.motor, undefined)
})
