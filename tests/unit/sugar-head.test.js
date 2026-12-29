import { pair } from '../../tools/mixed-sugar.mjs'
import { act, restore, tick } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import assert from 'node:assert/strict'
import test from 'node:test'
test('拼单按杯号取糖，手压后只补缺额，重复扫描不扣费', () => {
  const s = pair()
  act(s, '糖泵', 1)
  for (const h of [1, 0, 1, 0]) act(s, '读签头', h)
  assert.deepEqual(
    s.hands.map((c) => c.sugar),
    [1, 2],
  )
  assert.equal(s.syrup.left, 17)
  assert.equal(s.ledger.flows.糖浆, -30)
  assert.equal(s.ledger.flows.设备, -2400)
  act(s, '糖泵', 0)
  assert.match(act(s, '读签头', 0), /多了/)
})
test('读签头断料后换瓶读档补足，同一杯不重加', () => {
  let s = pair()
  s.syrup.left = 1
  assert.match(act(s, '读签头', 1), /差一泵/)
  s = restore(JSON.parse(JSON.stringify(s)))
  for (const id of [0, '糖瓶架', '糖泵', '糖瓶架']) act(s, id, 0)
  act(s, '读签头', 1)
  assert.equal(s.syrup.left, 19)
  assert.equal(s.hands[1].sugar, 2)
  assert.equal(s.ledger.flows.糖浆, -20)
})
test('污手、容量不足、封杯、无签和作废签不出糖', () => {
  const s = pair()
  const c = s.hands[1]
  s.clean.hands[1] = true
  assert.match(act(s, '读签头', 1), /洗手/)
  s.clean.hands[1] = false
  c.tea = 481
  assert.match(act(s, '读签头', 1), /装不下/)
  c.tea = 0
  c.lid = true
  assert.match(act(s, '读签头', 1), /封杯/)
  act(s, '标签机', 0)
  assert.match(act(s, '读签头', 0), /有效/)
  c.lid = false
  tick(s, 220)
  assert.match(act(s, '读签头', 1), /有效/)
  assert.equal(s.syrup.left, 20)
})
test('联机抢最后两泵，全糖先取，半糖不会透支', () => {
  const s = room(pair())
  s.partner.hands[0] = s.hands[1]
  s.hands[1] = null
  s.syrup.left = 2
  const scan = (seat) => command(s, seat, { id: '读签头', h: 0 })
  assert.match(scan(1), /全糖/)
  assert.match(scan(0), /空了/)
  assert.equal(s.partner.hands[0].sugar, undefined)
  assert.equal(s.syrup.left, 0)
  tick(s, 0.3)
  assert.equal(s.partner.hands[0].sugar, 1)
  tick(s, 0.31)
  assert.equal(s.partner.hands[0].sugar, 2)
  assert.equal(s.hands[0].sugar, undefined)
})
test('同一设计部拼单，手压糖泵与读签两路均可乱序做完四杯', () => {
  for (const installed of [false, true]) {
    const s = pair(installed)
    s.auto = s.sensor = true
    s.tea = 1500
    s.teaDate = 200
    s.melon = 1
    s.fruitDates = [150]
    s.kitchen.milk = 260
    s.kitchen.milkUntil = 160
    s.kitchen.pot = { stage: 'ready', end: 20, left: 1, stirs: 3 }
    for (const h of [0, 1]) {
      act(s, '鲜奶', h)
      if (installed) act(s, '读签头', h)
      else for (let i = 0; i <= h; i++) act(s, '糖泵', h)
      act(s, h ? '珍珠锅' : '加冰', h)
    }
    function tea(h) {
      act(s, 1, h)
      tick(s, 5)
      act(s, 1, h)
      act(s, '封杯', h)
    }
    tea(1)
    tea(0)
    for (let i = 0; i < 4; i++) {
      tick(s, 0.24)
      for (const h of [0, 1]) act(s, '摇匀', h)
    }
    for (const h of [1, 0]) {
      act(s, '出餐', h)
      assert.equal(s.hands[h], null)
      act(s, '取杯', h)
      act(s, '选签2/' + (h + 1), h)
      if (installed) assert.match(act(s, '读签头', h), /不加糖/)
      if (h)
        for (const id of ['加瓜', '暴锤', '暴锤', '暴锤', '暴锤', '加冰'])
          act(s, id, h)
      tea(h)
      act(s, '出餐', h)
    }
    assert.equal(s.served, 4)
    assert.equal(s.ledger.flows.售茶, 3000)
    assert.equal(s.ledger.flows.糖浆, -30)
    assert.equal(s.tea, 380)
    assert.ok(!s.book.queue.some((o) => o.id === 2))
  }
})
