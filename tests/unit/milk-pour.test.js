import { milkPurchase, openMilkGap } from '../../src/milk-stock.js'
import { openMilkPlan } from '../../src/prep-screen.js'

import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { guide } from '../../src/guide.js'
import { room, asSeat, pourSignals } from '../../src/coop.js'

test('多压一份奶，按跟单保住原签，分到一半读档，做完原单还剩一杯奶', () => {
  let s = fresh()
  s.book.locals = 3
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 26.6)
  act(s, '接单开关', 0)
  for (const id of ['鲜奶', '取杯', '标签机', '鲜奶', '鲜奶']) {
    act(s, id, 0)
    tick(s, 0.4)
  }
  const { until, label } = s.hands[0]
  assert.match(guide(s)[1], /分走多加的奶/)
  act(s, '取杯', 1)
  for (let i = 0; i < 9; i++) {
    if (i === 4) s = restore(JSON.parse(JSON.stringify(s)))
    assert.match(guide(s)[1], /按住 Z/)
    tick(s, 0.1)
    act(s, '分茶手中', 0, 0.1)
  }
  assert.deepEqual(
    s.hands.map((c) => c.milk),
    [130, 130],
  )
  assert.deepEqual(s.hands[0].label, label)
  assert.equal(s.hands[1].until, until)
  const deadline = s.book.queue[0].due
  while (!s.served && s.time < deadline) {
    const [id, line] = guide(s)
    assert.notEqual(id, '倒掉', line)
    if (/等绿灯|等三格|盯住|浸泡中|冲洗中|等珍珠/.test(line)) tick(s, 0.12)
    else {
      act(s, id ?? '摇匀', /右键|按住 E/.test(line) ? 1 : 0)
      tick(s, 0.3)
    }
  }
  assert.equal(s.served, 1)
  assert.equal(s.ledger.milkFlow.sent, 130)
  assert.equal(s.ledger.wasteMilk, 0)
  assert.ok(
    [...s.slots, ...s.hands].some((c) => c?.milk === 130 && c.until === until),
  )
})

test('两席分奶同步，拿走接杯即停，倒入茶底不改茶量和更早期限', () => {
  for (const seat of [0, 1]) {
    const s = room(),
      signals = pourSignals()
    s.positions[seat].x = -2
    const hands = (seat ? s.partner : s).hands
    hands[1] = { ...cup(), milk: 260, until: 90 }
    s.slots[3] = { ...cup(), tea: 220, until: 60 }
    const run = () => signals.run(s, seat, { h: 1, id: '分茶3' }, 0)
    const read = () => asSeat(s, 1 - seat, () => signals.read(s, 20))
    run()
    assert.deepEqual(read(), [null, 3])
    assert.equal(s.slots[3].tea, 220)
    assert.equal(s.slots[3].until, 60)
    const left = hands[1].milk
    assert.equal(left + s.slots[3].milk, 260)
    s.slots[3] = null
    tick(s, 0.1)
    run()
    assert.deepEqual(read(), [null, null])
    assert.equal(hands[1].milk, left)
  }
})

test('分奶逐毫升守恒，高帧率细倒、容量、污染和混料边界', () => {
  for (const hz of [10, 60, 144]) {
    const s = fresh()
    s.hands[1] = { ...cup(), milk: 260, until: 100 }
    s.slots[3] = cup()
    for (let j = 0; j < hz; j++) {
      tick(s, 1 / hz)
      act(s, '细倒3', 1, 1 / hz)
    }
    assert.equal(s.slots[3].milk, 60)
    s.slots[3].tea = 439.5
    tick(s, 0.1)
    act(s, '分茶3', 1, 0.1)
    assert.equal(s.hands[1].milk, 200)
    s.slots[3] = cup()
    for (const bad of [
      { sugar: 1 },
      { tea: 10 },
      { lid: true },
      { until: 0 },
      { ice: true },
      { tainted: true },
      { pearls: 1 },
      { shakes: 1 },
    ]) {
      s.hands[1] = { ...cup(), milk: 200, until: 100, ...bad }
      tick(s, 0.1)
      act(s, '分茶3', 1, 0.1)
      assert.equal(s.hands[1].milk, 200)
    }
  }
})

test('三份纯奶一杯带走，顺次分两垫，柜、手、台合计仍是一盒', () => {
  const s = fresh()
  for (const id of ['鲜奶', '取杯', '鲜奶', '鲜奶', '鲜奶']) {
    act(s, id, 0)
    tick(s, 0.5)
  }
  assert.equal(s.hands[0].milk, 390)
  for (const pad of [3, 4]) {
    act(s, '取杯', 1)
    act(s, pad, 1)
    for (let j = 0; j < 12; j++) {
      tick(s, 0.1)
      act(s, '分茶' + pad, 0, 0.1)
    }
    assert.equal(s.slots[pad].milk, 130)
    assert.equal(s.slots[pad].until, s.kitchen.milkUntil)
  }
  assert.equal(s.hands[0].milk, 130)
  assert.equal(s.kitchen.milk, 390)
  assert.equal(s.ledger.wasteMilk, 0)
})

function waitingMilk() {
  const s = fresh()
  s.book.locals = 3
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 26.6)
  act(s, '接单开关', 0)
  s.dairy.shelf = []
  return s
}

test('分装奶抵备料和小禾采购缺口，取走、污染、混料和取件到期立即重算', () => {
  const s = waitingMilk()
  const o = s.book.queue[0]
  o.pickupAt = 92
  const gap = () => openMilkGap(s, [o])
  const plan = () => openMilkPlan(s, [{ at: 92, need: 130 }])
  const milk = { ...cup(), milk: 130, until: 190 }
  s.slots[3] = milk
  assert.equal(gap(), 0)
  assert.equal(milkPurchase(s), undefined)
  assert.deepEqual(plan(), { gap: 0, short: 0 })
  for (const bad of [
    { tea: 50 },
    { stale: true },
    { tainted: true },
    { lid: true },
    { until: 92 },
    { label: { id: 99 } },
    { sugar: 1 },
    { milk: 80 },
  ]) {
    s.slots[3] = { ...milk, ...bad }
    assert.equal(gap(), 130, JSON.stringify(bad))
    assert.equal(plan().gap, 130)
    assert.equal(milkPurchase(s), '订小奶')
  }
  s.slots[3] = { ...milk, until: 92 }
  assert.equal(plan().short, 130)
  s.slots[4] = { ...milk, until: 140 }
  s.slots[5] = milk
  assert.equal(guide(s)[0], 4)
  s.slots[3].until = 130
  assert.equal(guide(s)[0], 3)
})

test('签杯补奶中途暂停，奶源与签杯各计一次，任一提前到期就要补货', () => {
  const s = waitingMilk()
  const o = s.book.queue[0]
  o.pickupAt = 90
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  s.hands[1] = { ...cup(), milk: 130, until: 120 }
  for (let i = 0; i < 9; i++) {
    tick(s, 0.1)
    act(s, '分茶手中', 1, 0.1)
    assert.equal(milkPurchase(s), undefined)
  }
  assert.equal(s.hands[0].milk, 130)
  s.hands[0].until = 90
  assert.equal(milkPurchase(s), '订小奶')
})

test('多压的第二份分走期间不重复订货', () => {
  const s = waitingMilk()
  const o = s.book.queue[0]
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  act(s, '取杯', 1)
  o.left = o.qty = 2
  Object.assign(s.hands[0], { milk: 260, until: 180 })
  for (let i = 0; i < 9; i++) {
    assert.equal(openMilkGap(s, [o]), 0)
    tick(s, 0.1)
    act(s, '分茶手中', 0, 0.1)
  }
  assert.equal(openMilkGap(s, [o]), 0)
  s.hands[1].tainted = true
  assert.equal(openMilkGap(s, [o]), 130)
})

for (const mode of ['整份', '签在手上', '签在台面', '余两份', '补半杯']) {
  test('空奶柜跟单复用到交付 · ' + mode, () => {
    const s = waitingMilk()
    s.slots[3] = {
      ...cup(),
      milk: mode === '余两份' ? 260 : mode === '补半杯' ? 70 : 130,
      until: 260,
    }
    if (mode !== '余两份' && mode !== '整份') {
      act(s, '取杯', 0)
      act(s, '标签机', 0)
      if (mode === '补半杯') Object.assign(s.hands[0], { milk: 60, until: 220 })
      if (mode === '签在台面') act(s, 4, 0)
    }
    for (let i = 0; i < 450 && !s.served; i++) {
      const [id, line] = guide(s)
      assert.doesNotMatch(line, /订奶|赊两盒|回收|送奶入柜/)
      if (/等绿灯|等三格|盯住|浸泡中|冲洗中|等珍珠/.test(line)) tick(s, 0.12)
      else if (/给签杯补奶|给另一手分奶/.test(line)) {
        act(s, '分茶' + (id ?? '手中'), +/按住 [XE]/.test(line), 0.1)
        tick(s, 0.1)
      } else {
        act(s, id ?? '摇匀', +/右键|按住 E/.test(line))
        tick(s, 0.3)
      }
    }
    assert.equal(s.served, 1)
    assert.equal(s.ledger.milkFlow.sent, 130)
    assert.equal(s.ledger.wasteMilk || 0, 0)
    assert.equal(s.dairy.eta, null)
    if (mode === '余两份')
      assert.ok([...s.slots, ...s.hands].some((c) => c?.milk === 130))
  })
}

test('未贴签分奶中断，只认同一次倾倒，双席与两台交接后按早期算一份', () => {
  const s = room(waitingMilk())
  const o = s.book.queue[0]
  o.pickupAt = 92
  o.qty = o.left = 3
  const gap = () => openMilkGap(s, [o])
  const plan = () => openMilkPlan(s, [{ at: 92, need: 390 }])
  for (const [pad, amount] of [[3, 260], [5, 130]]) {
    s.hands = [{ ...cup(), milk: amount, until: 200 }, cup()]
    act(s, '分茶手中', 0, 0.1)
    act(s, pad, 0)
    act(s, pad + 1, 1)
  }
  assert.equal(gap(), 0)
  assert.equal(plan().gap, 0)
  s.slots[4].tainted = true
  s.slots[5].lid = true
  assert.equal(gap(), 260)
  assert.equal(plan().gap, 260)
  s.slots[4].tainted = false
  s.slots[5].lid = false
  s.slots[4].until = 92
  assert.deepEqual(plan(), { gap: 130, short: 130 })
  assert.equal(gap(), 130)
  s.slots[4].until = 200
  asSeat(s, 1, () => act(s, 4, 1))
  assert.equal(gap(), 0)
  delete s.partner.hands[1].milkSplit
  assert.equal(gap(), 130)
  assert.equal(plan().gap, 130)
})

for (const mode of ['手中', '单垫', '两垫', '已有签杯', '留一份']) {
  test('断货读档续倒同份纯奶到交付 · ' + mode, () => {
    let s = waitingMilk()
    const ml = mode === '留一份' ? 260 : 130
    s.hands = [{ ...cup(), milk: ml, until: 260 }, cup()]
    act(s, '分茶手中', 0, 0.1)
    if (mode !== '手中') act(s, 4, 1)
    if (mode !== '单垫' && mode !== '手中') act(s, 3, 0)
    if (mode === '已有签杯') {
      act(s, '取杯', 0)
      act(s, '标签机', 0)
    }
    s = restore(JSON.parse(JSON.stringify(s)))
    let resumed = false
    for (let i = 0; i < 450 && !s.served; i++) {
      const [id, line] = guide(s)
      resumed ||= line.includes('续倒同份奶')
      assert.doesNotMatch(line, /订奶|赊两盒|回收|送奶入柜/)
      const pouring = /给签杯补奶|续倒同份奶/.test(line)
      if (!/等绿灯|等三格|盯住|浸泡中|冲洗中|等珍珠/.test(line))
        act(s, pouring ? '分茶' + (id ?? '手中') : id ?? '摇匀', +/右键|按住 [XE]/.test(line), 0.1)
      tick(s, pouring ? 0.1 : 0.3)
    }
    assert.ok(resumed)
    assert.equal(s.served, 1)
    assert.equal(s.ledger.milkFlow.sent, 130)
    assert.equal(s.ledger.wasteMilk || 0, 0)
    assert.equal(s.dairy.eta, null)
    assert.equal([...s.hands, ...s.slots].reduce((n, c) => n + (c?.milk || 0), 0), ml - 130)
  })
}

test('签杯多压两份，松手后原接杯移到台面，另手同量散奶不能顶替', () => {
  const s = waitingMilk()
  const o = s.book.queue[0]
  o.qty = o.left = 3
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], { milk: 390, until: 180 })
  act(s, '取杯', 1)
  act(s, '分茶手中', 0, 0.1)
  act(s, 3, 1)
  s.hands[1] = { ...cup(), milk: 16, until: 180 }
  assert.equal(guide(s)[0], 3)
  assert.equal(openMilkGap(s, [o]), 0)
  s.slots[3].tainted = true
  assert.equal(openMilkGap(s, [o]), 130)
  assert.doesNotMatch(guide(s)[1], /给另一手分奶/)
})
