import test from 'node:test'
import assert from 'node:assert/strict'
import { guide, focusTicket } from '../../src/guide.js'
import { act, fresh, tick, restore } from '../../src/shop.js'

for (const overfill of [false, true])
  test(
    overfill
      ? '接过量后按提示回收、洗手、补签再交付'
      : '首杯全程由提示选目标，取错捣棒也能继续',
    () => {
      let s = fresh()
      let wrong = overfill
      act(s, '捣棒', 1)
      const targets = []
      for (let i = 0; i < 140 && !s.served; i++) {
        const before = JSON.stringify(s)
        const [id, text] = guide(s)
        assert.equal(JSON.stringify(s), before)
        if (i === 14) s = restore(JSON.parse(before))
        if (s.open) {
          tick(s, wrong ? 4.5 : 3.75)
          wrong = false
        }
        if (/等绿灯|等三格|浸泡中|冲洗中/.test(text)) {
          tick(s, 0.5)
          continue
        }
        targets.push(id)
        act(s, id, text.includes('右键') ? 1 : 0)
        tick(s, 0.3)
      }
      assert.equal(s.served, 1, targets.join(','))
      assert.equal(s.book.queue.length, 0)
      assert.equal(targets.includes('倒掉'), overfill)
      assert.equal(guide(s)[0], '接单开关')
    },
  )
test('空放和过量接茶时优先关阀，关阀后再提篮或取杯', () => {
  const s = fresh()
  s.open = true
  assert.equal(guide(s)[0], '茶阀')
})
test('其他订单不引导做西瓜，阀下按鲜奶茶标签提示茶量', () => {
  const s = fresh()
  s.book.queue.push({ drink: 'latte', qty: 1 })
  assert.equal(guide(s)[0], null)
  s.slots[1] = { tea: 180, label: { drink: 'latte' } }
  s.open = true
  assert.match(guide(s)[1], /220 ml/)
})
for (const [n, drink] of [
  [1, 'foam'],
  [2, 'jasmine'],
  [3, 'latte'],
  [4, 'boba'],
  [6, 'boba'],
  [15, 'pink'],
  [5, 'snow'],
  [13, 'sunset'],
  [21, 'pearlSnow'],
])
  test('跟单从空茶桶到交付 ' + drink + ' ' + n, () => {
    let s = fresh()
    s.book.locals = n
    act(s, '下架melon', 0)
    act(s, '接单开关', 0)
    tick(s, 26.6)
    assert.equal(s.book.queue[0].drink, drink)
    const trail = []
    const deadline = s.book.queue[0].due
    for (let i = 0; s.time < deadline && !s.served; i++) {
      const [id, line] = guide(s)
      if (i === 40) s = restore(JSON.parse(JSON.stringify(s)))
      if (/等绿灯|等三格|盯住|浸泡中|冲洗中|等珍珠/.test(line)) {
        tick(s, 0.12)
        continue
      }
      if (line.includes('沿冰缓倒')) {
        act(s, '分茶' + id, line.includes('按住 E') ? 1 : 0, 0.1)
        tick(s, 0.1)
        continue
      }
      const result = act(s, id ?? '摇匀', /右键|按住 E/.test(line) ? 1 : 0)
      trail.push([line, result])
      tick(s, 0.3)
    }
    assert.equal(s.served, 1, JSON.stringify(trail.slice(-6)))
    assert.equal(
      trail.some(([a]) => a.includes('回收')),
      false,
    )
  })
test('茶桶放空后先送出已完成的茶，拿错单不叫人倒掉', () => {
  const s = fresh()
  s.book.locals = 2
  act(s, '下架melon', 0)
  act(s, '接单开关', 0)
  tick(s, 26.6)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  s.hands[1] = { label: { ...o }, tea: 380, lid: true, ice: o.ice }
  assert.deepEqual(guide(s), ['出餐', '右键点出餐牌交给' + o.guest])
  s.hands[1].label.id++
  s.hands[1].milk = 130
  assert.match(guide(s)[1], /另一单/)
})
for (const n of [8, 10])
  test(
    n === 8
      ? '隔壁拼单按四种杯签连续做，中途读档'
      : '骑手两杯同袋，寄放第一杯后读档继续',
    () => {
      let s = fresh()
      s.book.locals = n
      act(s, '接单开关', 0)
      tick(s, 26.6)
      let restored = false
      const trail = [],
        numbers = new Set()
      for (let i = 0; i < 900 && s.book.queue.length; i++) {
        const [id, line] = guide(s)
        const ticket = focusTicket(s)
        if (ticket?.id === 2) numbers.add(ticket.n)
        if (
          !restored &&
          (n === 8 ? s.served === 3 : s.bays.甲位?.cups.length === 1)
        ) {
          s = restore(JSON.parse(JSON.stringify(s)))
          restored = true
        }
        if (
          /等绿灯|等三格|盯住|浸泡中|冲洗中|等珍珠|等骑手|等纸签/.test(line)
        ) {
          tick(s, 0.12)
          continue
        }
        const result = act(s, id ?? '摇匀', /右键|按住 E/.test(line) ? 1 : 0)
        trail.push([line, result])
        tick(s, 0.3)
      }
      assert.equal(s.served, n === 8 ? 5 : 3, JSON.stringify(trail.slice(-5)))
      assert.ok(restored)
      assert.deepEqual([...numbers], n === 8 ? [1, 2, 3, 4] : [1, 2])
      assert.equal(s.bays.甲位, null)
      assert.ok(!trail.some(([a]) => a.includes('回收')))
    },
  )

test('拼单打乱杯序，手拿第二杯时不把阀下第一杯当西瓜茶', () => {
  const s = fresh()
  s.book.locals = 8
  act(s, '接单开关', 0)
  tick(s, 26.8)
  act(s, '接单开关', 0)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], {
    tea: 300,
    fruit: true,
    hits: 4,
    ice: true,
    lid: true,
  })
  act(s, '出餐', 0)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  act(s, 1, 0)
  act(s, '取杯', 1)
  act(s, '标签机', 1)
  assert.equal(focusTicket(s).n, 2)
  assert.equal(s.slots[1].label.n, 1)
  const [pad, line] = guide(s)
  assert.match(line, /右键.*寄放/)
  act(s, pad, 1)
  assert.equal(focusTicket(s).n, 1)
  assert.equal(guide(s)[0], '烧水机')
})
test('补印签落在纸卷尾部，跟单和实际取签都优先做退杯', () => {
  const s = fresh()
  s.book.locals = 8
  act(s, '接单开关', 0)
  tick(s, 26.8)
  act(s, '接单开关', 0)
  for (const fruit of [true, false]) {
    act(s, '取杯', 0)
    act(s, '标签机', 0)
    Object.assign(s.hands[0], {
      tea: 300,
      fruit,
      hits: 4,
      ice: true,
      lid: true,
    })
    act(s, '出餐', 0)
  }
  assert.equal(s.hands[0].tainted, '退杯')
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  tick(s, 0.5)
  assert.equal(s.printer.roll.at(-1).n, 1)
  const focus = focusTicket(s)
  assert.equal(focus.n, 1)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  assert.equal(s.hands[0].label, focus)
})

test('珍珠单先等够开锅的水，持茶包时用另一只手开锅', () => {
  for (const half of [true, false]) {
    const s = fresh()
    s.book.locals = 4
    act(s, '下架melon', 0)
    act(s, '接单开关', 0)
    tick(s, 26.6)
    act(s, '接单开关', 0)
    if (half) act(s, '珍珠份量', 0)
    act(s, '烧水机', 0)
    act(s, '茶包', 0)
    assert.match(guide(s)[1], half ? /一升先开/ : /两升先开/)
    tick(s, half ? 2 : 4)
    assert.deepEqual(guide(s), ['珍珠锅', '右键开锅煮珍珠'])
    act(s, '珍珠锅', 1)
    assert.equal(s.hands[0].tool, '茶包')
    assert.equal(s.boiler.litres, 0)
  }
})

for (const cash of [0, 5])
  test('干珠空架跟单到交付，开班余额 ' + cash, () => {
    let s = fresh()
    s.book.locals = 6
    s.ledger.opening = cash * 100
    s.money = cash
    s.dry.count = s.dry.consigned = 0
    act(s, '下架melon', 0)
    act(s, '接单开关', 0)
    tick(s, 26.6)
    const trail = []
    const deadline = s.book.queue[0].due
    while (!s.served && s.time < deadline) {
      const [id, line] = guide(s)
      if (/等绿灯|等三格|盯住|浸泡中|冲洗中|等珍珠|等干珠/.test(line)) {
        tick(s, 0.12)
        continue
      }
      const result = act(s, id ?? '摇匀', /右键|按住 E/.test(line) ? 1 : 0)
      trail.push([id, line, result])
      if (id === '收干珠') s = restore(JSON.parse(JSON.stringify(s)))
      tick(s, 0.3)
    }
    assert.equal(s.served, 1, JSON.stringify(trail.slice(-3)))
    assert.equal(s.dry.count, cash ? 2 : 0)
    assert.equal(s.ledger.flows[cash ? '订干珠' : '赊干珠'], cash ? -500 : -200)
    assert.ok(s.ledger.credit.repaid > 0)
    assert.equal(s.money, cash ? 3.6 : 1.6)
  })
test('双桶同亮先提更早的一桶，已有一桶过浸则先保住另一桶', () => {
  const s = fresh()
  s.money = 100
  act(s, '备茶桶', 0)
  s.time = 60
  for (const [main, backup, first] of [
    [44, 35, '备茶桶'],
    [35, 44, '泡茶'],
    [19, 22, '备茶桶'],
    [21, 18, '泡茶'],
  ]) {
    s.steepedAt = main
    s.reserve.steepedAt = backup
    assert.equal(guide(s)[0], first)
  }
})
test('黄线只教净瓜底，先加料或没有锤透时读茶量', () => {
  const s = fresh()
  s.open = true
  const cup = { tea: 210, label: { drink: 'melon' }, fruit: true, hits: 4 }
  s.slots[1] = cup
  assert.match(guide(s)[1], /近侧.*400 黄线/)
  for (const extra of [
    { sugar: 1 },
    { ice: true },
    { milk: 30 },
    { pearls: 1 },
    { hits: 2 },
    { fruit: false },
  ]) {
    s.slots[1] = { ...cup, ...extra }
    assert.match(guide(s)[1], /300 ml/)
  }
  s.slots[1] = { ...cup, tea: 291 }
  assert.match(guide(s)[1], /关水/)
})

for (const wrong of [0, 1]) {
  test('错拿另一单，指向空垫保留两张签并按原单交齐 · 手 ' + wrong, () => {
    let s = fresh()
    act(s, '接单开关', 0)
    tick(s, 27)
    act(s, '接单开关', 0)
    for (const h of [1 - wrong, wrong]) {
      act(s, '取杯', h)
      act(s, '标签机', h)
    }
    const [first, second] = s.book.queue.map((o) => o.id)
    if (wrong === 1) {
      act(s, 1, wrong)
      assert.equal(guide(s)[0], 1)
      act(s, 1, wrong)
    }
    const [pad, line] = guide(s)
    assert.match(
      line,
      new RegExp(
        (wrong ? '右键' : '左键') +
          '寄放另一单 #' +
          second +
          '，接着做 #' +
          first,
      ),
    )
    assert.ok(pad >= 0 && pad !== 1)
    act(s, pad, wrong)
    s = restore(JSON.parse(JSON.stringify(s)))
    assert.equal(s.slots[pad].label.id, second)
    assert.equal(s.hands[1 - wrong].label.id, first)
    const trail = []
    for (let i = 0; i < 700 && s.served < 2; i++) {
      const [id, line] = guide(s)
      if (!/等绿灯|等三格|盯住|浸泡中|冲洗中/.test(line)) {
        assert.notEqual(id, '倒掉')
        trail.push([line, act(s, id, +line.includes('右键'))])
      }
      tick(s, 0.2)
    }
    assert.equal(s.served, 2, JSON.stringify(trail.slice(-5)))
    assert.equal(s.ledger.errors, 0)
  })
}

test('无普通空垫时不往摇茶机寄放，先交另一手合格的现点杯', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  for (const h of [0, 1]) {
    act(s, '取杯', h)
    act(s, '标签机', h)
  }
  s.shaker = { jobs: {} }
  for (let i = 0; i < 11; i++) s.slots[i] = { tea: 0 }
  assert.equal(guide(s)[0], 21)
  s.slots[21] = { tea: 0 }
  s.slots[22] = { tea: 0 }
  assert.match(guide(s)[1], /先腾一块空垫/)
  const c = s.hands[0]
  Object.assign(c, {
    tea: 300,
    fruit: true,
    hits: 4,
    ice: c.label.ice,
    sugar: c.label.sugar,
    lid: true,
  })
  assert.equal(guide(s)[0], '出餐')
  act(s, '出餐', 0)
  assert.equal(s.served, 1)
  assert.equal(s.hands[1].label.id, s.book.queue[0].id)
})

for (const h of [0, 1])
  test(
    '跟单只引导把有效同单签贴到空杯 · ' + (h ? '右' : '左') + '手拿签',
    () => {
      const s = fresh()
      s.book.visits = 3
      act(s, '接单开关', 0)
      act(s, '接单开关', 0)
      tick(s, 17)
      act(s, '标签机', h)
      act(s, '取杯', 1 - h)
      const hint = () => guide(s, undefined, undefined, true)
      const first = s.hands[h].strip[0]
      const cup = s.hands[1 - h]
      const [id, text, ticket] = hint()
      assert.equal(id, null)
      assert.match(text, h ? /E 贴到手中杯/ : /Q 贴到手中杯/)
      assert.equal(ticket, first)
      for (const [target, key, value] of [
        [cup, 'tea', 220],
        [cup, 'lid', true],
        [first, 'void', true],
        [first, 'id', 999],
        [s.clean.hands, h, true],
      ]) {
        const original = target[key]
        target[key] = value
        assert.doesNotMatch(hint()[1], /贴到手中杯/)
        target[key] = original
      }
      act(s, '手中贴签', h)
      assert.equal(cup.label, first)
      assert.equal(hint()[0], '标签机')
      act(s, '标签机', h)
      assert.equal(s.hands[h], null)
      assert.equal(s.printer.roll.length, 4)
      assert.equal(focusTicket(s, true), first)
    },
  )
