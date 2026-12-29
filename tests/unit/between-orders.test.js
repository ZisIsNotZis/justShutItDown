import { closingGuide } from '../../src/closing-guide.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { post, settle, clock } from '../../src/day.js'
import { soilRod } from '../../src/hygiene.js'
function breakTime() {
  const s = fresh()
  act(s, '接单开关', 0)
  s.book.queue = []
  s.printer.roll = []
  s.served = 1
  s.book.next = s.time + 20
  s.clean.board = 2
  soilRod(s)
  return s
}
test('等客时洗棒擦台并行，读档后用原来的手继续擦，洗净后不反复取工具', () => {
  let s = breakTime()
  assert.equal(guide(s)[0], '捣棒')
  act(s, '捣棒', 1)
  assert.match(guide(s)[1], /右键送洗/)
  act(s, '清洗站', 1)
  assert.ok(s.clean.cycle)
  assert.equal(guide(s)[0], '抹布')
  act(s, '抹布', 1)
  s = restore(JSON.parse(JSON.stringify(s)))
  for (const target of ['暴锤', '切瓜', '切瓜', '抹布']) {
    const [id, text] = guide(s)
    assert.equal(id, target)
    assert.match(text, /右键/)
    act(s, id, 1)
    tick(s, 0.3)
  }
  assert.ok(s.clean.cycle)
  tick(s, 2)
  assert.equal(s.clean.rod, false)
  assert.equal(guide(s)[0], '清洗站')
  act(s, '清洗站', 1)
  assert.equal(guide(s)[0], null)
})
test('顾客进门后先接单，放回抹布才取杯，连续跟单或搭档在时不催打扫', () => {
  const s = breakTime()
  assert.equal(guide(s, undefined, [], true)[0], null)
  s.partner = { hands: [null, null] }
  assert.equal(guide(s)[0], null)
  delete s.partner
  act(s, '抹布', 1)
  tick(s, 21)
  assert.equal(guide(s)[0], '接单开关')
  act(s, '接单开关', 0)
  assert.equal(guide(s)[0], '抹布')
  assert.match(guide(s)[1], /右键/)
})
test('看当前收支判断首赌，杯数够了但净现金尚未转正仍提示缺口', () => {
  const s = breakTime()
  s.served = 3
  act(s, '接单开关', 0)
  post(s, '售茶', 800)
  assert.match(guide(s)[1], /0.01/)
  post(s, '纸板回收', 1)
  assert.match(guide(s)[1], /条件已够/)
  post(s, '杯材', -30)
  assert.doesNotMatch(guide(s)[1], /条件已够/)
  assert.equal(s.wins, 0)
})
for (const tool of ['捣棒', '抹布']) {
  for (const h of [0, 1])
    test('拿着' + tool + '来单时，空手点停单屏能真的停单 ' + h, () => {
      const s = breakTime()
      act(s, tool, h)
      tick(s, 21)
      const [id, text] = guide(s)
      const other = text.startsWith('右键') ? 1 : 0
      assert.equal(other, 1 - h)
      act(s, id, other)
      assert.equal(s.book.accepting, false)
      assert.equal(s.hands[h].tool, tool)
      assert.equal(s.book.queue.length, 1)
    })
}
test('十杯赌约报实际缺杯数，退杯或取消不能提示兑现', () => {
  const s = breakTime()
  s.day = 2
  s.wins = 1
  s.served = 8
  act(s, '接单开关', 0)
  assert.match(guide(s)[1], /还差 2 杯/)
  s.served = 11
  assert.match(guide(s)[1], /十杯赌约条件已够/)
  s.ledger.errors = 1
  s.ledger.missed = 2
  assert.match(guide(s)[1], /退杯 1 单，取消 2 杯/)
  assert.doesNotMatch(guide(s)[1], /条件已够/)
})
test('第二场连麦按实际售茶明细数款，少于四款时念打烊时间', () => {
  for (const kinds of [1, 4, 6]) {
    const s = breakTime()
    s.time = 300
    s.day = 2
    s.wins = 1
    s.served = 10
    s.ledger.sales = { 未售: { cups: 0 } }
    for (let i = 0; i < kinds; i++)
      s.ledger.sales['茶' + i] = { cups: i === 0 ? 11 - kinds : 1 }
    settle(s)
    const quote = s.calls.rounds[1].quote
    assert.ok(quote.includes(kinds >= 4 ? kinds + ' 款' : clock(300)))
    assert.equal(s.history[0].quote, quote)
  }
})

test('等客时右手持棒直接按洗棒，改收班则先停单，阀门仍优先', () => {
  const s = breakTime()
  act(s, '装洗棒座', 0)
  act(s, '捣棒', 1)
  assert.equal(guide(s)[0], '原位洗棒')
  assert.match(guide(s)[1], /右键/)
  assert.equal(closingGuide(s)[0], '接单开关')
  s.open = true
  assert.equal(closingGuide(s)[0], '茶阀')
  s.open = false
  act(s, '接单开关', 0)
  assert.equal(closingGuide(s)[0], '原位洗棒')
  act(s, '原位洗棒', 1)
  assert.equal(s.hands[1], null)
  assert.ok(s.clean.localRod)
})

test('赌约分清还能追的杯数和无法挽回的失误，不催顾客继续下单', () => {
  for (const [wins, key, value, reason] of [
    [1, 'errors', 1, /退杯 1 单/],
    [2, 'spilled', 0.4, /已洒 1 ml/],
    [3, 'missed', 2, /取消 2 杯/],
  ]) {
    const s = breakTime()
    s.day = 5
    s.wins = wins
    act(s, '接单开关', 0)
    assert.doesNotMatch(guide(s)[1], /明天再赌/)
    s.ledger[key] = value
    const hint = guide(s)[1]
    assert.match(hint, reason)
    assert.match(hint, /明天再赌/)
    assert.doesNotMatch(hint, /还差|条件已够|点绿屏继续/)
    s.served = s.ledger.contracts = 100
    settle(s)
    assert.equal(s.history[0].won, false)
  }
})

test('等客时避开压着落珠的杯垫，镜头和溅液各自擦净，换布不免洗手', () => {
  const s = breakTime()
  s.clean.rod = false
  s.clean.bench = s.clean.board = 0
  s.clean.pearls = { 8: 1 }
  s.clean.splashes = { 7: { ml: 50 } }
  s.slots[8] = { tea: 0 }
  s.clean.sensorSmear = 1
  act(s, '抹布', 1)
  for (const id of [7, '杯签感应']) {
    assert.equal(guide(s)[0], id)
    act(s, id, 1)
  }
  assert.equal(s.clean.pearls[8], 1)
  act(s, '清洗站', 1)
  act(s, '抹布', 1)
  assert.deepEqual(s.clean.hands, [false, true])
  assert.equal(guide(s)[0], '清洗站')
  act(s, '清洗站', 1)
  s.slots[8] = null
  assert.equal(guide(s)[0], '抹布')
})
