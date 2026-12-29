import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { motorIntent } from '../../src/citrus-prep.js'
import { earnLemon, lemonRow, finishLemonRow } from '../../tools/sim/simulate-lemon.mjs'
import { guide } from '../../src/guide.js'
import { equipmentQuote } from '../../src/equipment-quote.js'

for (const drink of ['lemon', 'melonLemon']) {
  test(
    drink + ' 四杯预约从第四天排杯到售出，机器替下手捣，计件按杯去重',
    () => {
      const a = lemonRow(drink)
      const b = restore(JSON.parse(JSON.stringify(a)))
      const manual = finishLemonRow(a, false)
      act(b, '计件器', 0)
      assert.match(equipmentQuote(b, '偏心锤头'), /买完余/)
      act(b, '偏心锤头', 0)
      assert.equal(
        guide(b, undefined, null, true, true, false, true, false, 'left')[0],
        '五杯锤',
      )
      const machine = finishLemonRow(b)
      assert.ok(machine.prepared < manual.prepared)
      assert.equal(a.ledger.handHits, drink === 'lemon' ? 16 : 32)
      assert.equal(b.ledger.machineHits, a.ledger.handHits)
      assert.ok(!b.ledger.handHits)
      assert.equal(b.ledger.machineLog.sold, 4)
      for (const name of ['五杯锤', '偏心锤头'])
        assert.deepEqual(b.ledger.machineLog.rows[name], {
          touched: 4,
          sold: 4,
        })
    },
  )
}
test('偏心锤头接手已捶半杯，左右落点读档，后排坏签和缺冰不落锤', () => {
  let s = lemonRow()
  act(s, 3, 0)
  act(s, '暴锤', 0)
  act(s, 3, 0)
  s.slots[4].label.void = true
  s.slots[5].ice = false
  s.slots[6].until = s.time + 0.6
  act(s, '偏心锤头', 0)
  act(s, '五杯锤', 0)
  tick(s, 0.74)
  assert.equal(s.press.side, -1)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 0.32)
  assert.equal(s.press.side, 1)
  tick(s, 10)
  assert.equal(s.press.count, 3)
  assert.equal(s.slots[3].hits, 4)
  assert.equal(s.slots[3].zest, 2)
  assert.deepEqual(
    s.slots.slice(4, 7).map((c) => c.hits),
    [0, 0, 0],
  )
})
test('读签和定量联动均不向冰柠檬杯补茶，壶里留原量', () => {
  for (const scales of [true, false]) {
    const s = lemonRow()
    s.money = 300
    for (const id of ['偏心锤头', '大口阀', '大口阀']) act(s, id, 0)
    tick(s, 6)
    if (s.jug.running) act(s, '大口阀', 0)
    if (scales) {
      act(s, '定量壶嘴', 0)
      act(s, '读签秤', 0)
      assert.ok(s.jug.scales)
    }
    const ml = s.jug.dock.tea
    assert.ok(ml > 0)
    act(s, '联动泵', 0)
    act(s, '联动泵', 0)
    assert.ok(s.press.linked)
    tick(s, 20)
    assert.equal(s.press.count, 16)
    assert.equal(s.jug.dock.tea, ml)
    assert.equal(s.press.filled, 0)
  }
})
test('两席重复购买只付一次，跑动中不可改装，停机再接着打', () => {
  const s = room(lemonRow())
  const buy = (seat) => command(s, seat, { id: '偏心锤头', h: 0 })
  assert.match(buy(1), /太远/)
  s.positions[1].x = -1.1
  act(s, '五杯锤', 0)
  assert.match(buy(1), /回位/)
  tick(s, 4)
  buy(1)
  buy(0)
  assert.equal(s.ledger.flows.设备, -12400)
  act(s, '五杯锤', 0)
  tick(s, 0.47)
  act(s, '五杯锤', 0)
  tick(s, 3)
  assert.equal(s.press.count, 1)
  act(s, '五杯锤', 0)
  tick(s, 12)
  assert.equal(s.press.count, 16)
})

function shortAdvice(s, short = 'left', bulk = false) {
  return guide(s, undefined, null, false, true, bulk, true, false, short)
}
test('短排与大单独立，双手读档后仍按杯号配料，压头只补四份', () => {
  let s = earnLemon(4, 1, 'melonLemon')
  s.money += 150
  for (const id of ['五杯锤', '偏心锤头', '装电切', '收柠檬']) act(s, id, 0)
  tick(s, 24)
  act(s, '收柠檬', 0)
  act(s, '洗瓜', 0)
  tick(s, 2.5)
  act(s, '洗瓜', 0)
  act(s, '柠檬架', 0)
  assert.deepEqual(shortAdvice(s, false, 'left').slice(0, 2), [
    '切柠檬',
    'Shift + 左键电切一颗',
  ])
  let pair = false
  for (let i = 0; i < 130; i++) {
    const [id, line, label] = shortAdvice(s)
    const h = line.includes('右键') ? 1 : 0
    if (id === '五杯锤') {
      assert.notEqual(shortAdvice(s, false, 'left')[0], id)
      act(s, id, h)
      break
    }
    if (line.includes('边排边贴')) {
      act(s, id, 0)
      act(s, id, 1)
    } else if (id !== null) {
      if (id === '加冰' || id === '柠檬片' || id === '加瓜') {
        assert.equal(s.hands[h].label.n, label.n)
        if (s.hands.every((c) => c?.label)) pair = true
      }
      act(s, id === '切柠檬' ? motorIntent(s, h) : id, h)
    }
    tick(s, 0.2)
    s = restore(JSON.parse(JSON.stringify(s)))
  }
  assert.equal(pair, true)
  assert.equal(s.ledger.motorLoads, 4)
  assert.ok(!s.ledger.flows.柠檬片)
  assert.equal(s.press.stage, 'travel')
  tick(s, 16)
  assert.equal(s.press.count, 32)
  assert.deepEqual(
    s.slots.slice(3, 7).map((c) => c.label.n),
    [1, 2, 3, 4],
  )
})
test('左排有废签、缺冰或另一只手有工具时，不继续拿第二杯', () => {
  const s = lemonRow()
  act(s, '偏心锤头', 0)
  for (const c of s.slots.slice(3, 7)) c.ice = false
  act(s, 3, 0)
  assert.equal(shortAdvice(s)[0], 4)
  s.slots[5].label.void = true
  assert.notEqual(shortAdvice(s)[0], 4)
  delete s.slots[5].label.void
  s.ice.bin = 1
  assert.notEqual(shortAdvice(s)[0], 4)
  s.ice.bin = 5
  act(s, '捣棒', 1)
  assert.notEqual(shortAdvice(s)[0], 4)
})
