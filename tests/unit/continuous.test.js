import test from 'node:test'
import assert from 'node:assert/strict'
import { continuous } from '../../tools/sim/simulate-continuous.mjs'
import { guide, focusTicket } from '../../src/guide.js'
import { act, tick } from '../../src/shop.js'

for (const seed of [5, 42])
  test('插单仍跟杯，换糖往返不占持杯手，不擅自暂停平台 · ' + seed, () => {
    let overtaken = false,
      empty
    const result = continuous(seed, 2, true, (s, id) => {
      const label = s.hands.find((c) => c?.label && !c.label.void)?.label
      if (
        label &&
        label.id !== s.book.queue[0]?.id &&
        s.book.queue.some((o) => o.id === label.id)
      ) {
        overtaken = true
        assert.equal(focusTicket(s, true).id, label.id)
        assert.notEqual(focusTicket(s)?.id, label.id)
      }
      if (!empty && id === '糖瓶架') empty = structuredClone(s)
    })
    assert.ok(overtaken)
    assert.equal(result.missed, 0)
    const s = empty
    s.syrup.empty += s.syrup.full
    s.syrup.full = 0
    const next = () => guide(s, undefined, undefined, true)
    const use = (id) => {
      const [target, msg] = next()
      assert.equal(target, id, msg)
      assert.match(msg, /右键/)
      act(s, target, 1)
    }
    const cup = s.hands[0]
    use('加急换糖')
    assert.match(next()[1], /等换糖/)
    tick(s, 30)
    if (seed === 5) use('珍珠锅')
    use('白糖瓶')
    use('糖浆交接')
    use('糖泵')
    use('糖瓶架')
    assert.equal(s.hands[0], cup)
    assert.equal(s.syrup.left, 20)
    assert.ok(s.book.accepting)
  })

test('连单只为在排的缺口提前叫瓜，能等到用完，也不会重复计算在途或已备好的份量', () => {
  let example
  continuous(1, 2, true, (s, id) => {
    if (!example && id === '订瓜' && s.melon) example = structuredClone(s)
  })
  const next = (s, early = true) => guide(s, undefined, undefined, true, early)
  assert.equal(example.melon, 1)
  assert.equal(next(example, false)[0], '取杯')
  assert.match(next(example)[1], /缺 1 份瓜.*¥8.*18 秒到/)
  for (const change of [
    (s) => (s.money = 7),
    (s) => (s.supply.stock = 1),
    (s) => (s.supply.spare = 1),
    (s) => {
      act(s, '订瓜', 0)
      assert.equal(s.supply.eta, 18)
    },
    (s) => {
      s.supply.eta = 0
    },
    (s) => {
      act(s, '取杯', 0)
      Object.assign(s.hands[0], { fruit: true, until: s.time + 10 })
      act(s, 3, 0)
      assert.ok(s.slots[3].fruit)
    },
    (s) => {
      act(s, '请备料员', 0)
      s.prepper.receive = true
      s.prepper.fruitPrep = true
      s.prep.sink = { remaining: 1 }
    },
    (s) => {
      act(s, '请备料员', 0)
      s.prepper.receive = true
      s.prepper.fruitPrep = true
      s.prep.board = { cuts: 6, until: s.time + 1 }
    },
    (s) => {
      act(s, '请备料员', 0)
      s.prepper.hands[0] = { tool: '瓜箱' }
    },
  ]) {
    const s = structuredClone(example)
    change(s)
    assert.notEqual(next(s)[0], '订瓜', String(change))
  }
})

test('双手各送一袋不漏洗，捣棒用净手拿，清洗机占用时仍可先洗手', () => {
  let s
  continuous(9, 2, true, (state, id, line) => {
    if (!s && line.includes('扎第二袋')) s = structuredClone(state)
  })
  const step = (id, h) => {
    const [target, msg] = guide(s, undefined, undefined, true)
    assert.equal(target, id, msg)
    assert.ok(msg.startsWith(h ? '右键' : '左键'), msg)
    act(s, id, h)
  }
  step('扎袋', 1)
  assert.ok(s.hands.every((c) => c.tool === '厨余袋'))
  assert.deepEqual(s.clean.hands, [true, true])
  const bags = s.ledger.trash?.bags ?? 0
  step('厨余桶', 0)
  step('厨余桶', 1)
  assert.equal(s.ledger.trash.bags, bags + 2)
  s.clean.rod = false
  step('清洗站', 0)
  step('清洗站', 1)
  assert.deepEqual(s.clean.hands, [false, false])
  s.clean.rod = true
  s.clean.rodUntil = s.time
  s.clean.hands[1] = true
  s.meter = { ready: s.time + 1 }
  assert.equal(guide(s, undefined, undefined, true)[0], '清洗站')
  s.meter.ready = s.time
  step('捣棒', 0)
  step('清洗站', 0)
  assert.ok(s.clean.cycle > 0)
  assert.equal(s.clean.hands[1], true)
  step('清洗站', 1)
  assert.deepEqual(s.clean.hands, [false, false])
})
