import { storedPortions } from '../../src/melon.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { moveStation } from '../../src/layout.js'
import { cup } from '../../src/prep.js'
function start() {
  const s = fresh()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  tick(s, 1)
  s.hands[0] = { ...cup(), fruit: true, hits: 4, tea: 300, until: 120 }
  act(s, '标签机', 0)
  act(s, 8, 0)
  act(s, '请店员', 0)
  return s
}
test('店员沿真实动线接杯，玩家手和卫生相互独立，途中存档不重复支付', () => {
  const s = start()
  s.hands[1] = cup()
  s.clean.hands[1] = true
  tick(s, 2.65)
  assert.equal(s.staff.hands[1].label.id, 1)
  assert.equal(s.slots[8], null)
  const t = restore(JSON.parse(JSON.stringify(s)))
  tick(t, 4)
  assert.equal(t.staff.served, 1)
  assert.ok(t.staff.walked > 4)
  assert.equal(t.money, 13)
  assert.deepEqual(t.hands, s.hands)
  assert.deepEqual(t.clean.hands, [false, true])
  act(t, 4, 1)
  act(t, '清洗站', 1)
  act(t, '撤冰清洗', 0)
  tick(t, 2)
  act(t, '打烊', 0)
  assert.equal(t.history[0].staffCups, 1)
  assert.equal(t.history[0].flows.工资, -2400)
  assert.equal(t.staff, null)
  act(t, '次日', 0)
  act(t, '请店员', 0)
  assert.equal(t.staff, null)
})
test('玩家先取、挡路、暂停接杯均不隔空交付，恢复后不再收费', () => {
  const s = start()
  tick(s, 1)
  act(s, 8, 0)
  tick(s, 5)
  assert.equal(s.served, 0)
  act(s, 8, 0)
  tick(s, 6, { x: 0.76, z: 1.12 })
  assert.equal(s.staff.task, '借过一下！')
  assert.equal(s.served, 0)
  act(s, '请店员', 0)
  tick(s, 4)
  assert.ok(s.slots[8])
  act(s, '请店员', 0)
  tick(s, 8)
  assert.equal(s.staff.served, 1)
  assert.equal(s.money, 13)
})
test('冰台移到后排需多跑路，去冰单跳过冰台', () => {
  const plain = start(),
    far = start(),
    noIce = start()
  for (const s of [far, noIce]) {
    moveStation(s, '加冰')
    moveStation(s, '后台')
  }
  noIce.book.queue[0].ice = false
  noIce.slots[8].label.ice = false
  for (const s of [plain, far, noIce]) {
    tick(s, 12)
    assert.equal(s.served, 1)
  }
  assert.ok(far.staff.walked > plain.staff.walked + 1)
  assert.ok(noIce.staff.walked < far.staff.walked)
})
test('持杯时撤单，右排满则请求腾位，归还原杯和废签', () => {
  const s = start()
  s.book.queue[0].due = 4
  tick(s, 2.6)
  const held = s.staff.hands[1]
  for (let i = 8; i <= 12; i++) s.slots[i] = cup()
  tick(s, 5)
  assert.ok(held.label.void)
  assert.equal(s.staff.task, '右排腾一格！')
  act(s, 10, 0)
  tick(s, 4)
  assert.equal(s.slots[10], held)
  assert.equal(s.staff.hands[1], null)
  assert.equal(s.served, 0)
})
test('未配齐、过期、骑手单留给玩家处理', () => {
  for (const change of [
    (s) => (s.slots[8].tea = 50),
    (s) => (s.slots[8].until = 1.5),
    (s) => (s.book.queue[0].riderAt = 3),
  ]) {
    const s = start()
    change(s)
    tick(s, 10)
    assert.equal(s.staff.served, 0)
    assert.ok(s.slots[8])
  }
})

test('右排五杯接力，移到后排的冰台增加步行和出餐用时，工资不变', () => {
  function run(back) {
    const s = fresh()
    s.book.visits = 3
    act(s, '接单开关', 0)
    act(s, '接单开关', 0)
    tick(s, 1)
    if (back) {
      moveStation(s, '加冰')
      moveStation(s, '后台')
    }
    for (let i = 8; i <= 12; i++) {
      s.hands[0] = { ...cup(), fruit: true, hits: 4, tea: 300, until: 150 }
      act(s, '标签机', 0)
      act(s, i, 0)
    }
    act(s, '请店员', 0)
    for (let step = 0; step < 500 && s.served < 5; step++) tick(s, 0.1)
    assert.equal(s.staff.served, 5)
    assert.equal(s.money, 41)
    assert.equal(s.book.contracts, 1)
    return [s.time - 1, s.staff.walked]
  }
  const usual = run(false),
    rear = run(true)
  console.log(
    '五杯交付（秒、米）',
    usual.map((v) => v.toFixed(2)),
    rear.map((v) => v.toFixed(2)),
  )
  assert.ok(rear[0] > usual[0] && rear[1] > usual[1])
})
test('零交付仍发工资，梁叔在日结提到闲置', () => {
  const s = fresh()
  act(s, '请店员', 0)
  act(s, '打烊', 0)
  assert.equal(s.money, -2)
  assert.match(s.history[0].quote, /工资/)
})
test('鲜奶茶按签封盖再摇，四次完成才能收款', () => {
  const s = start()
  const o = s.book.queue[0],
    c = s.slots[8]
  o.drink = c.label.drink = 'latte'
  o.sugar = c.label.sugar = 1
  Object.assign(c, { milk: 130, tea: 220, fruit: false, sugar: 1 })
  tick(s, 8)
  assert.equal(c.shakes, 4)
  assert.equal(s.ledger.flows.售茶, 900)
  assert.equal(s.staff.served, 1)
})

test('搬杯架不冻住出餐，搬冰台绕到后门，库存分别扣减', () => {
  for (const station of ['取杯', '加冰']) {
    const s = start()
    moveStation(s, station)
    tick(s, 14)
    assert.equal(s.staff.served, 1)
    assert.equal(s.moving, station)
    assert.equal(s.ice.bin, station === '加冰' ? 12 : 11)
    assert.equal(s.ice.reserve, station === '加冰' ? 23 : 24)
    assert.match(act(s, '出餐', 0), /搬台/)
  }
})
test('持杯等封杯台，读档后按新位置重新走，不能隔空封杯', () => {
  let s = start()
  moveStation(s, '封杯')
  tick(s, 7)
  assert.equal(s.staff.task, '先放下封杯台！')
  assert.equal(s.staff.hands[1].lid, false)
  assert.equal(s.staff.hands[1].ice, true)
  s = restore(JSON.parse(JSON.stringify(s)))
  moveStation(s, '后台')
  tick(s, 0.4)
  assert.equal(s.staff.hands[1].lid, false)
  tick(s, 6)
  assert.equal(s.staff.served, 1)
  assert.equal(s.ice.bin, 11)
})

test('同一对鲜奶茶与珍珠鲜奶茶，搬冰台和停靠后台的路线与消耗', async () => {
  const { handover } = await import('../../tools/mixed-sugar.mjs')
  function run(place) {
    const s = handover()
    s.staff.assignment = 3
    s.staff.dairy = true
    if (place) {
      moveStation(s, '加冰')
      if (place === '后台') moveStation(s, place)
    }
    let n = 0
    while (s.staff.served < 2 && n < 300) {
      tick(s, 0.1)
      n++
    }
    assert.equal(s.staff.served, 2)
    assert.equal(s.ice.bin, place === '手中' ? 12 : 11)
    assert.equal(s.ice.reserve, place === '手中' ? 23 : 24)
    return [n / 10, Number(s.staff.walked.toFixed(2))]
  }
  const runs = [null, '后台', '手中'].map(run)
  console.log('混单秒米', runs)
  assert.ok(runs[2][1] > runs[0][1])
})

function fruitShift() {
  const s = fresh()
  s.layout.加瓜 = '后台'
  s.prep.catchDates = [80, 81, 82, 83, 84]
  act(s, '请店员', 0)
  act(s, '店员补瓜', 0)
  return s
}
test('阿满端盒途中不复制，暂停仍归盒，日结按实际送到份数', () => {
  const s = fruitShift()
  tick(s, 5)
  assert.equal(s.staff.hands[0]?.count, 5)
  assert.equal(s.melon, 0)
  assert.match(act(s, '接瓜盒', 1), /端走/)
  assert.match(act(s, '打烊', 0), /归还接瓜盒/)
  const t = restore(JSON.parse(JSON.stringify(s)))
  act(t, '请店员', 1)
  tick(t, 10)
  assert.equal(t.staff.fruitMoved, 5)
  assert.deepEqual(t.staff.hands, [null, null])
  assert.deepEqual(t.fruitDates, [80, 81, 82, 83, 84])
  assert.equal(t.staff.task, '休息')
  act(t, '打烊', 0)
  assert.match(t.history[0].quote, /送了 5 份瓜/)
  assert.equal(t.history[0].staffFruit, 5)
  assert.equal(t.history[0].wasteFruit, 5)
})
test('补瓜遇到玩家堵住后台，过期整盒带回，不入台不计业绩', () => {
  const s = fruitShift()
  s.prep.catchDates = [9, 11, 11, 11, 11]
  tick(s, 5)
  tick(s, 3, { x: 2.27, z: 2.24 })
  assert.equal(s.staff.task, '借过一下！')
  assert.equal(s.staff.hands[0].count, 5)
  tick(s, 3)
  assert.equal(s.melon, 0)
  assert.equal(s.staff.fruitMoved, undefined)
  assert.deepEqual(s.prep.catchDates, [9, 11, 11, 11, 11])
  act(s, '接瓜盒', 0)
  assert.equal(s.ledger.wasteFruit, 5)
})
test('未端盒先接杯，玩家抢先取瓜就取消空跑', () => {
  const s = start()
  s.layout.加瓜 = '后台'
  s.prep.catchDates = [100, 100, 100, 100, 100]
  act(s, '店员补瓜', 0)
  tick(s, 1)
  assert.equal(s.staff.task, '接杯')
  tick(s, 5)
  assert.equal(s.staff.served, 1)
  assert.equal(s.staff.task, '端瓜')
  act(s, '接瓜盒', 1)
  tick(s, 6)
  assert.equal(s.staff.task, '候单')
  assert.equal(s.hands[1].count, 5)
  assert.equal(s.melon, 0)
})
test('接瓜盒离台后切配机不能往空位出瓜，归盒后自动续切', () => {
  const s = fruitShift()
  s.money = 70
  act(s, '切配机', 0)
  s.prep.board = { cuts: 2, until: 90, next: s.time + 0.32 }
  tick(s, 5)
  assert.equal(s.staff.hands[0].count, 5)
  assert.equal(s.prep.board.cuts, 2)
  tick(s, 6)
  assert.equal(s.melon, 5)
  tick(s, 4)
  assert.equal(s.prep.finished, 1)
  assert.equal(storedPortions(s), 10)
})
test('同一盒瓜，台位改变补料往返路程，不能隔空还盒', () => {
  function run(location) {
    const s = fruitShift()
    if (location === '左二') {
      moveStation(s, '取杯')
      moveStation(s, '左一')
      moveStation(s, '加瓜')
      moveStation(s, '左二')
    }
    const w = s.staff
    while (!w.hands[0] && s.time < 8) tick(s, 0.1)
    assert.ok(w.hands[0]?.catchTray)
    const start = s.time,
      x = w.walked
    while (w.hands[0] && s.time < 20) tick(s, 0.1)
    assert.equal(w.fruitMoved, 5)
    assert.deepEqual(w.hands, [null, null])
    assert.equal(w.x, -2.4)
    return [+(s.time - start).toFixed(2), +(w.walked - x).toFixed(2)]
  }
  const close = run('左二'),
    rear = run('后台')
  console.log('端瓜到归盒（秒、米）', close, rear)
  assert.ok(close[0] < rear[0] && close[1] < rear[1])
})

test('阿满手上临期的团单杯直接走到窗口，骑手单仍须装袋', () => {
  for (const rider of [false, true]) {
    const s = start()
    const o = s.book.queue[0]
    o.qty = o.left = 5
    o.admin = true
    if (rider) o.riderAt = s.time + 1
    const c = s.slots[8]
    c.label.qty = 5
    c.until = s.time + 14
    c.lid = true
    c.ice = true
    s.staff.bagging = true
    tick(s, 0.2)
    assert.equal(s.served, 0)
    const copy = restore(JSON.parse(JSON.stringify(s)))
    tick(copy, 7)
    assert.equal(
      copy.served,
      rider ? 0 : 1,
      JSON.stringify([copy.staff.task, copy.staff.hands, copy.book.queue[0]]),
    )
    assert.equal(copy.staff.packed ?? 0, rider ? 1 : 0)
    assert.equal(copy.ledger.errors, 0)
  }
})
