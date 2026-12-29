import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pair, handover } from '../../tools/mixed-sugar.mjs'
import { operate, act, restore, tick } from '../../src/shop.js'
import { pairDoseStamp } from '../../src/paired-dose.js'
import { room, command, asSeat } from '../../src/coop.js'
import { doseEnd } from '../../src/counter-dose.js'
import { errorFor } from '../../src/drinks.js'

function ready() {
  const s = pair()
  s.kitchen.milk = 780
  s.kitchen.milkUntil = 150
  s.hands[1].pearls = 1
  for (const c of s.hands) {
    c.tea = 220
    c.until = 120
  }
  return s
}
test('奶糖接力与手动逐杯同量同价，过渡时读档，两杯按不同冰糖封口摇匀', () => {
  let auto = ready()
  const manual = structuredClone(auto)
  for (const h of [1, 0]) operate(manual, '鲜奶', h)
  for (const h of [1, 0]) operate(manual, '读签头', h)
  operate(auto, '双杯量奶', 0)
  tick(auto, 0.1)
  operate(auto, '双杯读糖', 0)
  const before = structuredClone(auto)
  operate(auto, '双杯量奶', 0)
  operate(auto, '双杯读糖', 0)
  assert.deepEqual(auto, before)
  assert.equal(doseEnd(auto.hands[1].dose), auto.hands[0].dose.start)
  tick(auto, 0.7)
  assert.equal(auto.hands[0].dose.field, 'milk')
  assert.equal(auto.hands[1].dose.field, 'sugar')
  auto = restore(JSON.parse(JSON.stringify(auto)))
  tick(auto, 1.2)
  tick(manual, 2)
  assert.deepEqual(auto.hands, manual.hands)
  assert.deepEqual(auto.ledger.flows, manual.ledger.flows)
  assert.equal(auto.syrup.left, 17)
  assert.equal(auto.kitchen.milk, 520)
  act(auto, '加冰', 0)
  for (const h of [0, 1]) {
    act(auto, '封杯', h)
    for (let n = 0; n < 4; n++) {
      tick(auto, 0.42)
      act(auto, '摇匀', h)
    }
    const c = auto.hands[h]
    assert.equal(errorFor(c, c.label, auto.time), '')
  }
})
test('半瓶先给右手，换瓶只补缺额；贴错、脏手、临期、超容各自拦截', () => {
  const s = ready()
  s.syrup.left = 1
  assert.match(operate(s, '双杯读糖', 0), /瓶空/)
  tick(s, 0.6)
  assert.equal(s.hands[1].sugar, 1)
  s.syrup.left = 20
  operate(s, '双杯读糖', 0)
  tick(s, 1)
  assert.equal(s.syrup.left, 18)
  for (const reason of ['void', 'dirty', 'expire', 'volume', 'mismatch']) {
    const t = ready(),
      c = t.hands[1]
    if (reason === 'void') c.label.void = true
    if (reason === 'dirty') t.clean.hands[1] = true
    if (reason === 'expire') c.until = t.time + 0.25
    if (reason === 'volume') c.tea = 390
    if (reason === 'mismatch') c.label.sugar = 1
    operate(t, '双杯量奶', 0)
    tick(t, 2)
    assert.equal(c.milk, undefined, reason)
    assert.equal(t.hands[0].milk, 130, reason)
  }
})
test('读签头没有安装时不自动扣款，奶快到期只允许来得及的杯', () => {
  const s = ready()
  s.syrup.reader = false
  assert.match(operate(s, '双杯量奶', 0), /安装/)
  assert.equal(s.kitchen.milk, 780)
  s.syrup.reader = true
  s.kitchen.milkUntil = s.time + 0.8
  assert.match(operate(s, '双杯量奶', 0), /余期不足/)
  assert.equal(s.kitchen.milk, 650)
})
test('搭档两杯旧指令不能跨换签、越距或重复扣料，另一席仍可用糖嘴', () => {
  const s = room(ready())
  s.partner.hands = s.hands
  s.hands = [null, null]
  const stamp = (id = '双杯量奶') => asSeat(s, 1, () => pairDoseStamp(s, id))
  const send = (id, twinStamp = stamp(id)) =>
    command(s, 1, { id, h: 0, twinStamp })
  const request = stamp()
  const queuedSugar = stamp('双杯读糖')
  s.positions[1].x = -2
  assert.match(send('双杯量奶'), /太远|够不着/)
  s.positions[1].x = 0.7
  s.partner.hands.reverse()
  assert.match(send('双杯量奶', request), /重新对杯/)
  s.partner.hands.reverse()
  send('双杯量奶')
  assert.equal(s.kitchen.milk, 520)
  assert.match(send('双杯量奶', request), /重新对杯/)
  act(s, '取杯', 0)
  command(s, 0, { id: '糖泵', h: 0 })
  send('双杯读糖', queuedSugar)
  assert.match(send('双杯读糖', queuedSugar), /重新对杯/)
  tick(s, 3)
  assert.equal(s.hands[0].sugar, 1)
  assert.equal(s.syrup.left, 16)
})

test('设计部拼单两杯由阿满收尾，逐泵和双杯接力都收十九元，读档不吞奶糖', () => {
  for (const mode of ['manual', 'split', 'relay']) {
    const reader = mode !== 'manual'
    let s = handover(reader)
    act(s, '计件器', 0)
    act(s, 8, 0)
    act(s, 9, 1)
    const start = s.time
    const sequence =
      mode === 'relay'
        ? [['双杯奶糖', 0]]
        : reader
          ? [
              ['双杯量奶', 0],
              ['双杯读糖', 0],
            ]
          : [
              ['鲜奶', 1],
              ['鲜奶', 0],
              ['糖泵', 1],
              ['糖泵', 1],
              ['糖泵', 0],
            ]
    for (const [id, h] of sequence) {
      operate(s, id, h)
      tick(s, 0.15)
    }
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, start + 2 - s.time)
    act(s, 8, 0)
    act(s, 9, 1)
    while (s.staff.served < 2 && s.time < start + 40) tick(s, 0.1)
    assert.equal(s.staff.served, 2)
    const log = s.ledger.machineLog
    assert.deepEqual(log.bar.players, {
      milk: 2,
      pumps: 3,
      scanned: reader ? 3 : 0,
      actions: sequence.length,
    })
    assert.equal(log.bar.staff, undefined)
    if (reader) assert.deepEqual(log.rows.糖泵读签头, { touched: 2, sold: 2 })
    assert.equal(s.ledger.flows.售茶, 1900)
    assert.equal(s.ledger.flows.糖浆, -30)
    assert.equal(s.kitchen.milk, 520)
    assert.equal(s.ledger.errors, 0)
  }
})
test('单杯空格按签连打，双侧读档不重复扣料，整杯余量不足就不启动', () => {
  for (const h of [0, 1]) {
    let s = ready()
    s.hands[1 - h] = null
    const id = '单杯奶糖'
    operate(s, id, h)
    assert.equal(s.hands[h].nextDose.slide, true)
    tick(s, 0.48)
    s = restore(JSON.parse(JSON.stringify(s)))
    operate(s, id, h)
    tick(s, 2)
    operate(s, id, h)
    assert.equal(s.kitchen.milk, 650)
    assert.equal(s.syrup.left, 19 - h)
    assert.equal(s.hands[h].sugar, 1 + h)
    assert.equal(s.hands[h].milk, 130)
  }
  for (const change of [
    (s) => (s.syrup.left = 1),
    (s) => (s.hands[1].tea = 306),
    (s) => (s.outlets = { sugar: 120 }),
    (s) => (s.clean.tip = 'ready'),
    (s) => (s.hands[1].label.void = true),
    (s) => (s.kitchen.milkUntil = s.time + 0.8),
    (s) => (s.syrup.reader = false),
  ]) {
    const s = ready()
    s.hands[0] = null
    change(s)
    const before = s.syrup.left
    operate(s, '单杯奶糖', 1)
    assert.equal(s.kitchen.milk, 780)
    assert.equal(s.syrup.left, before)
    assert.ok(!s.hands[1].dose)
  }
})
test('搭档单杯要同时够到奶糖两嘴，重复包不跨用量', () => {
  const s = room(ready())
  s.partner.hands[1] = s.hands[1]
  s.hands[1] = null
  const id = '单杯奶糖'
  const twinStamp = asSeat(s, 1, () => pairDoseStamp(s, id))
  const send = () => command(s, 1, { id, h: 1, twinStamp })
  s.positions[1].x = 1.4
  assert.match(send(), /糖嘴/)
  assert.equal(s.kitchen.milk, 780)
  s.positions[1].x = 0.7
  assert.match(send(), /已排糖浆/)
  assert.match(send(), /重新对杯/)
  tick(s, 2)
  assert.equal(s.partner.hands[1].sugar, 2)
  assert.equal(s.kitchen.milk, 650)
})

test('双杯连打沿用两次按键的出料轨迹，跨读档不丢两路计量', () => {
  let s = ready()
  const ref = structuredClone(s)
  operate(ref, '双杯量奶', 0)
  operate(ref, '双杯读糖', 0)
  assert.match(operate(s, '双杯奶糖', 0), /左 1 泵，右 2 泵/)
  for (const dt of [0.19, 0.44, 0.52, 0.8]) {
    tick(s, dt)
    tick(ref, dt)
    for (const key of ['hands', 'syrup', 'outlets', 'kitchen', 'ledger'])
      assert.deepEqual(s[key], ref[key])
    s = restore(JSON.parse(JSON.stringify(s)))
    operate(s, '双杯奶糖', 0)
  }
})
test('双杯连打先核两份，左杯放不下、第二份来不及、缺原料都不先扣右杯', () => {
  for (const change of [
    (s) => (s.kitchen.milk = 130),
    (s) => (s.syrup.left = 2),
    (s) => (s.clean.hands[0] = true),
    (s) => (s.hands[0].tea = 365),
    (s) => (s.hands[0].label.void = true),
    (s) => (s.kitchen.milkUntil = s.time + 1.4),
    (s) => (s.outlets = { sugar: 119.2 }),
    (s) => (s.clean.tip = 'held'),
    (s) => (s.hands[0].sugar = 2),
  ]) {
    const s = ready()
    change(s)
    const before = structuredClone(s)
    assert.match(operate(s, '双杯奶糖', 0), /两杯都没打/)
    for (const key of ['hands', 'syrup', 'outlets', 'kitchen', 'ledger'])
      assert.deepEqual(s[key], before[key])
  }
})
test('双杯连打只补差额，联机须够到两嘴，旧指令无效', () => {
  const s = room(ready())
  s.partner.hands = s.hands
  s.hands = [null, null]
  s.partner.hands[0].sugar = 1
  s.partner.hands[1].sugar = 1
  s.syrup.left = 1
  const id = '双杯奶糖'
  const twinStamp = asSeat(s, 1, () => pairDoseStamp(s, id))
  const send = () => command(s, 1, { id, h: 0, twinStamp })
  s.positions[1].x = 1.4
  assert.match(send(), /糖嘴/)
  s.positions[1].x = 0.7
  assert.match(send(), /左 0 泵，右 1 泵/)
  assert.match(send(), /重新对杯/)
  tick(s, 2)
  assert.deepEqual(
    s.partner.hands.map((c) => [c.milk, c.sugar]),
    [
      [130, 1],
      [130, 2],
    ],
  )
  assert.equal(s.syrup.left, 0)
})

test('阿满收尾时分开记人和店员，读签头以真实交付计分摊', () => {
  const s = handover()
  for (const id of ['计件器', '店员奶糖', '店员装袋']) act(s, id, 0)
  while (s.staff.served < 2 && s.time < 90) tick(s, 0.1)
  assert.deepEqual(s.ledger.machineLog.bar, {
    staff: { milk: 2, pumps: 3, scanned: 3, actions: 4 },
  })
  assert.deepEqual(s.ledger.machineLog.rows.糖泵读签头, { touched: 2, sold: 2 })
})
test('手压后续读签，先扣料后落杯，读档不抢记第一泵，空瓶和重复按键不增加次数', () => {
  let s = ready()
  s.money = 50
  act(s, '计件器', 0)
  operate(s, '糖泵', 1)
  operate(s, '读签头', 1)
  tick(s, 0.3)
  assert.equal(s.hands[1].sugar, 1)
  assert.equal(s.ledger.machineLog.rows.糖泵读签头.touched, 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 1)
  operate(s, '读签头', 1)
  s.syrup.left = 0
  operate(s, '读签头', 0)
  assert.deepEqual(s.ledger.machineLog.bar.players, {
    milk: 0,
    pumps: 2,
    scanned: 1,
    actions: 2,
  })
  assert.deepEqual(s.ledger.machineLog.rows.糖泵读签头, { touched: 1, sold: 0 })
})

test('阿满全托管连打沿用双嘴时间和原料，糖嘴被挡就先加奶，移开再补糖', () => {
  for (const blocked of [false, true]) {
    let s = handover()
    act(s, '计件器', 0)
    act(s, '店员奶糖', 1)
    act(s, '店员装袋', 0)
    const people = blocked ? [{ x: 0.21, z: 2.45 }] : []
    while (!s.staff.hands.some((c) => c?.dose) && s.time < 45)
      tick(s, 0.05, people)
    const cup = s.staff.hands.find((c) => c?.dose)
    assert.equal(cup.dose.field, 'milk')
    assert.equal(!!cup.nextDose?.slide, !blocked)
    s = restore(JSON.parse(JSON.stringify(s)))
    while (s.staff.served < 2 && s.time < 90) tick(s, 0.1)
    assert.equal(s.staff.served, 2)
    assert.equal(s.ledger.machineLog.bar.staff.actions, blocked ? 3 : 2)
    assert.equal(s.kitchen.milk, 520)
    assert.equal(s.syrup.left, 17)
  }
})
