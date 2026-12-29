import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { handover } from '../../tools/mixed-sugar.mjs'
import { milkRisk } from '../../src/pickup.js'
import { milkTicket } from '../../src/milk-meter.js'
import { milkWaitHint } from '../../src/milk-stock.js'
import { guide } from '../../src/guide.js'
function short() {
  const s = handover()
  act(s, '接单开关', 0)
  s.book.queue.shift()
  s.book.queue[0].riderAt = 41
  s.kitchen.milkUntil = 44
  return s
}
test('同秒到期，骑手要算核袋，预订可当面递，员工装袋还要等上一袋', () => {
  const s = short(),
    c = s.slots[8],
    o = s.book.queue[0]
  assert.match(milkRisk(s, c, 44), /骑手最快 14 秒/)
  assert.equal(milkRisk(s, c, 44.01), undefined)
  o.riderAt = null
  o.pickupAt = 41
  o.checkedAt = 45
  assert.equal(milkRisk(s, c, 44), undefined)
  assert.match(milkRisk(s, c, 48, true), /预订客预计 18 秒/)
  assert.equal(milkRisk(s, c, 48.01, true), undefined)
})
test('跟单提示换盒，撤奶付出真实损耗，开新盒后仍给原杯加奶', () => {
  const s = short()
  s.staff = null
  act(s, 8, 0)
  assert.equal(guide(s)[0], '撤余奶')
  assert.equal(s.kitchen.milk, 780)
  act(s, '撤余奶', 1)
  assert.equal(guide(s)[0], '鲜奶')
  act(s, '鲜奶', 1)
  assert.match(guide(s)[1], /130 ml/)
  act(s, '鲜奶', 0)
  tick(s, 0.5)
  assert.equal(s.hands[0].milk, 130)
  assert.equal(s.ledger.wasteMilk, 780)
})
test('员工不把临期奶送进待核袋，读档换盒后恢复工作', () => {
  let s = short()
  act(s, '店员装袋', 0)
  act(s, '店员奶糖', 0)
  tick(s, 5)
  assert.match(s.staff.task, /撤余奶/)
  assert.equal(s.kitchen.milk, 780)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '撤余奶', 0)
  act(s, '鲜奶', 0)
  tick(s, 9)
  assert.ok(s.kitchen.milk < 780)
})
test('延迟按签到达时按奶壶自己的期限复核，手动仍能倒，期限随杯', () => {
  const s = room(handover())
  s.positions[0].x = 0.8
  act(s, '定量奶壶', 0)
  act(s, '鲜奶', 0)
  const c = s.slots[8],
    jug = s.hands[0],
    pass = milkTicket(s, c)
  assert.ok(pass)
  s.book.queue[1].riderAt = jug.until - 3
  assert.equal(milkTicket(s, c), undefined)
  command(s, 0, {
    id: 8,
    h: 0,
    milkPass: pass,
    expectedTool: '定量奶壶',
    milkLoad: s.meter.load,
  })
  assert.equal(jug.count, 1)
  act(s, 8, 0)
  assert.equal(c.until, jug.until)
  assert.equal(jug.count, 0)
})

test('手拿奶壶跟单，另手开盒，按贴签余量装奶，出完送洗', () => {
  for (const h of [0, 1]) {
    let s = handover(true, false)
    act(s, '定量奶壶', h)
    for (const [id, key, text] of [
      ['鲜奶', 1 - h, /开新盒/],
      ['鲜奶', h, /点取 2 份/],
      ['鲜奶', h, /点取 1 份/],
      [8, h, /第 3 杯.*可加 2 杯/],
      [9, h, /第 4 杯.*可加 1 杯/],
      ['清洗站', h, /空奶壶送洗/],
    ]) {
      const [target, line] = guide(s)
      assert.equal(target, id, line)
      assert.ok(line.startsWith(key ? '右键' : '左键'))
      assert.match(line, text)
      act(s, target, key)
      s = restore(JSON.parse(JSON.stringify(s)))
    }
    assert.equal(s.kitchen.milk, 520)
    assert.equal(s.ledger.wasteMilk || 0, 0)
    assert.ok(s.meter.ready > s.time)
  }
})

test('扫码前改签、锁杯、到期和取件过晚都不多装，搭档抢先加奶也不倒掉余份', () => {
  for (const invalidate of [
    (s) => {
      s.slots[8].label.void = true
    },
    (s) => {
      s.slots[8].until = s.time
    },
    (s) => {
      s.press = { stage: 'strike', index: 8 }
    },
    (s) => {
      s.slots[8].label.sugar++
    },
  ]) {
    const s = handover()
    act(s, '定量奶壶', 0)
    invalidate(s)
    assert.match(guide(s)[1], /点取 1 份/)
    act(s, '鲜奶', 0)
    assert.equal(guide(s)[0], 9)
    s.slots[9].milk = 130
    assert.match(guide(s)[1], /还剩 1 份/)
    assert.equal(s.hands[0].count, 1)
  }
  const s = short()
  act(s, '定量奶壶', 0)
  assert.equal(guide(s)[0], '定量奶壶')
})

function pairedMilk(h = 0) {
  const s = handover()
  s.money = 100
  for (const id of ['定量奶壶', '鲜奶', '鲜奶']) act(s, id, h)
  act(s, '冰斗', 1 - h)
  return s
}
test('奶冰双扫按实际格数取冰，左右手互换，读档后不重复舀，挂回零弃冰', () => {
  for (const h of [0, 1]) {
    const s = pairedMilk(h)
    const [id, line] = guide(s)
    assert.equal(id, '加冰')
    assert.match(line, h ? /Shift \+ 左键舀一格/ : /Shift \+ 右键舀一格/)
    act(s, '单格加冰', 1 - h)
    const r = restore(JSON.parse(JSON.stringify(s)))
    assert.equal(guide(r)[0], 8)
    assert.match(guide(r)[1], h ? /再按住左键/ : /再按住右键/)
    act(r, 8, h)
    act(r, 8, 1 - h)
    act(r, 9, h)
    act(r, '冰斗', 1 - h)
    assert.equal(r.ledger.wasteIce || 0, 0)
    assert.equal(r.slots[8].milk, 130)
    assert.equal(Number(r.slots[8].ice), 1)
    assert.equal(r.slots[9].milk, 130)
    assert.equal(Number(r.slots[9].ice || 0), 0)
  }
})
test('开奶先腾手，前台只有一格就直接装，冰盒空了改走制冰机，断冰仍可加奶', () => {
  const s = pairedMilk()
  s.ice.bin = 1
  assert.match(guide(s)[1], /右键装冰斗/)
  s.ice.bin = 0
  assert.equal(guide(s)[0], '制冰机')
  s.ice.reserve = 0
  assert.match(guide(s)[1], /只扫奶.*补冰/)
  const t = handover(true, false)
  t.money = 100
  act(t, '冰斗', 0)
  act(t, '定量奶壶', 1)
  assert.equal(guide(t)[0], '冰斗')
  act(t, '冰斗', 0)
  assert.match(guide(t)[1], /左键空手开新盒/)
})
test('改签、隔空杯垫和忙碌工位切断双扫，跳过去冰杯，融水先排', () => {
  for (const change of [
    (s) => {
      s.slots[8].label.void = true
    },
    (s) => {
      s.slots[8] = null
    },
    (s) => {
      s.press = { stage: 'strike', index: 8 }
    },
    (s) => {
      s.slots[8].ice = true
    },
  ]) {
    const s = pairedMilk()
    change(s)
    const [id, line] = guide(s)
    assert.ok([8, 9].includes(id), line)
    assert.doesNotMatch(line, /再按住/)
  }
  const s = pairedMilk()
  act(s, '单格加冰', 1)
  s.hands[1].iceAt[0] = s.time - 120
  assert.match(guide(s)[1], /排水/)
})

function beforeOpening() {
  const s = handover(true, false)
  act(s, '接单开关', 0)
  s.book.queue.shift()
  s.book.queue[0].riderAt = s.time + 27
  s.dairy.shelf = [{ through: 3, exposed: 88 }, { through: 3 }]
  return s
}

test('同日短盒留给现场，按骑手核袋选奶，寄售到开盒才收费', () => {
  const s = beforeOpening()
  s.staff = null
  act(s, 8, 0)
  const balance = s.money
  s.dairy.shelf[1].consigned = true
  const [id, hint] = guide(s)
  assert.equal(id, '夹奶1')
  assert.match(hint, /右键夹第2盒.*寄售 ¥6/)
  act(s, id, 1)
  assert.equal(s.money, balance)
  assert.equal(guide(s)[0], '鲜奶')
  act(s, '鲜奶', 1)
  assert.equal(s.money, balance - 6)
  assert.equal(s.ledger.milkLots.chosen, 1)
  assert.equal(s.dairy.shelf[0].exposed, 88)
  assert.equal(s.kitchen.milkUntil, s.time + 420)
})

test('后日期不能越过短盒，现场单仍按原轮转，手动可以开', () => {
  const s = beforeOpening()
  s.staff = null
  act(s, 8, 0)
  s.dairy.shelf[1].through++
  assert.match(guide(s)[1], /同日奶都撑不到/)
  s.book.queue[0].riderAt = null
  assert.equal(guide(s)[0], '鲜奶')
  act(s, '鲜奶', 1)
  assert.equal(s.kitchen.milkExposed, 88)
})

test('阿满走到奶架夹盒，读档后开盒加奶，已有黄夹时留给店主决定', () => {
  for (const pinned of [false, true]) {
    let s = beforeOpening()
    if (pinned) act(s, '夹奶0', 0)
    act(s, '店员装袋', 0)
    act(s, '店员奶糖', 1)
    if (pinned) {
      tick(s, 5)
      assert.match(s.staff.task, /帮我夹第2盒/)
      assert.equal(s.kitchen.milk, 0)
      assert.ok(s.dairy.shelf[0].clip)
      continue
    }
    for (let i = 0; i < 60 && !s.dairy.shelf[1]?.clip; i++) tick(s, 0.1)
    assert.ok(s.dairy.shelf[1]?.clip)
    assert.ok(Math.abs(s.staff.x - 0.86) < 0.5)
    assert.equal(s.kitchen.milk, 0)
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 4)
    assert.equal(s.ledger.milkLots.chosen, 1)
    assert.equal(s.dairy.shelf[0].exposed, 88)
    assert.equal(s.kitchen.milk, 650)
  }
})

test('同一袋鲜奶茶与珍珠奶茶用同一盒，骑手核完才记两杯收入', () => {
  const s = beforeOpening()
  const order = s.book.queue[0]
  order.items = order.items.slice(2)
  order.qty = order.left = 2
  for (const i of [8, 9]) s.slots[i].label.n -= 2
  s.printer.roll = []
  act(s, '店员装袋', 0)
  act(s, '店员奶糖', 1)
  tick(s, 26)
  assert.equal(s.served, 0)
  assert.equal(s.ledger.flows.售茶 ?? 0, 0)
  assert.equal(s.kitchen.milk, 520)
  assert.equal(s.ledger.milkLots.chosen, 1)
  assert.equal(s.dairy.shelf[0].exposed, 88)
  const ready = restore(JSON.parse(JSON.stringify(s)))
  tick(ready, 9)
  assert.equal(ready.served, 2)
  assert.equal(ready.book.queue.length, 0)
  assert.equal(ready.ledger.flows.售茶, 1900)
  assert.equal(ready.ledger.wasteMilk ?? 0, 0)
})

test('阿满走向中格时店主先夹好，他不会碰第二下把黄夹撤掉', () => {
  const s = beforeOpening()
  act(s, '店员装袋', 0)
  act(s, '店员奶糖', 1)
  for (let i = 0; i < 50 && s.staff.target !== '夹奶1'; i++) tick(s, 0.1)
  assert.equal(s.staff.target, '夹奶1')
  assert.ok(!s.dairy.shelf[1].clip)
  act(s, '夹奶1', 0)
  tick(s, 5)
  assert.equal(s.ledger.milkLots.chosen, 1)
  assert.equal(s.kitchen.milkExposed, 0)
  assert.equal(s.dairy.shelf[0].exposed, 88)
})

test('按签装奶逐份核对台面，重复杯号只算一份，伙伴拿走杯子后不多装', () => {
  for (const h of [0, 1]) {
    let s = handover()
    act(s, '定量奶壶', h)
    s.slots[10] = structuredClone(s.slots[8])
    act(s, '按签装奶', h)
    s = restore(JSON.parse(JSON.stringify(s)))
    const c = s.slots[9]
    s.slots[9] = null
    assert.match(act(s, '按签装奶', h), /够了/)
    s.slots[9] = c
    act(s, '按签装奶', h)
    assert.match(act(s, '按签装奶', h), /够了/)
    assert.equal(s.kitchen.milk, 520)
    act(s, 8, h)
    assert.match(act(s, '按签装奶', h), /送洗/)
    act(s, 9, h)
    act(s, '清洗站', h)
    assert.equal(s.ledger.wasteMilk || 0, 0)
  }
})
test('签杯不再适用、出口占用、换盒和过期均不能续装，普通手动可预备', () => {
  for (const change of [
    (s, c) => (c.label.void = true),
    (s, c) => (c.milk = 130),
    (s, c) => (c.tea = 410),
    (s, c) => (c.tainted = true),
    (s, c) => (c.until = s.time - 1),
    (s) => (s.outlets = { milk: s.time + 1 }),
    (s) => (s.kitchen.milkBatch = 999),
    (s) => (s.hands[0].until = s.time),
    (s) => (s.clean.hands[0] = true),
  ]) {
    const s = handover()
    act(s, '定量奶壶', 0)
    act(s, '按签装奶', 0)
    change(s, s.slots[9])
    act(s, '按签装奶', 0)
    assert.equal(s.hands[0].count, 1)
    assert.equal(s.kitchen.milk, 650)
  }
  const s = handover()
  act(s, '定量奶壶', 0)
  for (let i = 0; i < 4; i++) act(s, '鲜奶', 0)
  assert.equal(s.hands[0].count, 3)
})

test('联机装壶核对位置、份数、奶盒和当前签杯，不重复消耗', () => {
  const s = room(handover())
  act(s, '定量奶壶', 0)
  const request = () => ({
    id: '按签装奶',
    h: 0,
    milkLoad: s.meter.load ?? 0,
    jugFill: [s.hands[0].count, s.kitchen.milkBatch ?? 0],
  })
  const send = (data) => command(s, 0, data)
  const first = request()
  Object.assign(s.positions[0], { x: 0.86, z: 0 })
  assert.match(send(first), /太远/)
  s.positions[0].z = 1.9
  assert.match(send({ ...first, jugFill: [0, 999] }), /奶盒已换/)
  assert.match(send(first), /装奶 1/)
  assert.match(send(first), /奶盒已换/)
  const second = request()
  s.slots[9].milk = 130
  assert.match(send(second), /够了/)
  delete s.slots[9].milk
  assert.match(send(second), /装奶 2/)
  assert.match(send(second), /奶盒已换/)
  assert.equal(s.kitchen.milk, 520)
})

test('取件前必过期，无其他杯可用且柜里有可接替的奶，准许当场换批', () => {
  let s = short()
  s.staff = null
  const o = s.book.queue[0]
  o.riderAt = 87
  s.kitchen.milkUntil = 90
  act(s, 8, 0)
  assert.equal(guide(s)[0], '撤余奶')
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '撤余奶', 1)
  assert.equal(s.ledger.wasteMilk, 780)
  act(s, '鲜奶', 1)
  assert.equal(guide(s)[0], '鲜奶')
  act(s, '撤余奶', 1)
  assert.equal(s.kitchen.milk, 780)
  assert.equal(s.ledger.wasteMilk, 780)
  act(s, '鲜奶', 0)
  tick(s, 0.5)
  assert.equal(s.hands[0].milk, 130)
  assert.ok(s.hands[0].until > 90)
})

test('提前撤奶复查当面递、早单、已加奶、接替批余期和取件期限', () => {
  const s = short()
  const o = s.book.queue[0]
  s.kitchen.milkUntil = 90
  o.riderAt = null
  o.pickupAt = 87
  const keep = () => {
    act(s, '撤余奶', 1)
    assert.equal(s.kitchen.milk, 780)
  }
  keep()
  o.pickupAt = 90
  const next = s.dairy.shelf
  s.dairy.shelf = []
  keep()
  s.dairy.shelf = next
  for (const pack of next) pack.exposed = 80
  keep()
  for (const pack of next) pack.exposed = 0
  s.book.queue.push({ id: 3, qty: 1, left: 1, drink: 'latte', due: 100 })
  keep()
  assert.match(milkWaitHint(s), /先做 #3/)
  s.book.queue.pop()
  for (const cup of s.slots.slice(8, 10)) cup.milk = 130
  keep()
  delete s.slots[9].milk
  act(s, '撤余奶', 1)
  assert.equal(s.kitchen.milk, 0)
})

test('提前撤奶后跟单指向同日长余期盒，隔日新盒不能越批', () => {
  const s = short()
  s.staff = null
  s.book.queue[0].riderAt = 87
  s.kitchen.milkUntil = 90
  const [a, b] = s.dairy.shelf
  a.exposed = 80
  b.through++
  act(s, 8, 0)
  act(s, '撤余奶', 1)
  assert.equal(s.kitchen.milk, 780)
  b.through--
  act(s, '撤余奶', 1)
  assert.equal(s.kitchen.milk, 0)
  const [slot, hint] = guide(s)
  assert.match(hint, /夹第2盒/)
  act(s, slot, 1)
  act(s, '鲜奶', 1)
  assert.ok(s.kitchen.milkUntil > 90)
})

test('联机撤奶迟到，换批或搭档已取一份都必须重看余量', () => {
  const s = room(short())
  s.positions[0] = { x: 0.65, z: 1.9, yaw: Math.PI }
  const stamp = [s.day, s.kitchen.milkBatch, s.kitchen.milk]
  const drain = (drainBatch) =>
    command(s, 0, { id: '撤余奶', h: 1, drainBatch })
  assert.match(drain([s.day, stamp[1] - 1, 780]), /余量已变/)
  assert.match(drain([s.day, stamp[1], 650]), /余量已变/)
  assert.equal(s.kitchen.milk, 780)
  drain(stamp)
  assert.equal(s.kitchen.milk, 0)
})

test('阿满遇到还剩一分钟却撑不到核袋的奶，请人撤奶，换盒后继续', () => {
  const s = short()
  s.book.queue[0].riderAt = 87
  s.kitchen.milkUntil = 90
  act(s, '店员装袋', 0)
  act(s, '店员奶糖', 0)
  tick(s, 5)
  assert.match(s.staff.task, /撤余奶/)
  act(s, '撤余奶', 0)
  act(s, '鲜奶', 0)
  tick(s, 9)
  assert.ok(s.kitchen.milk > 0 && s.kitchen.milk < 780)
})
