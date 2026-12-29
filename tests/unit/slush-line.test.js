import test from 'node:test'
import assert from 'node:assert/strict'
import { bookedShop } from '../../tools/sim/simulate-slush.mjs'
import { act, tick } from '../../src/shop.js'
import { guide, focusTicket } from '../../src/guide.js'
import { packSave, unpackSave } from '../../src/saves.js'

function firstBase() {
  const s = bookedShop()
  tick(s, 2)
  for (const id of ['取杯', '标签机', '加瓜', 1, '茶阀']) act(s, id, 0)
  tick(s, 1.875)
  for (const id of ['茶阀', 1, '糖泵', '加冰', '加冰', '加冰']) act(s, id, 0)
  return s
}
test('四杯先备后打，空杯继续拿下张签，读档后照跟单做完并自动核单', () => {
  let s = firstBase()
  const parked = [],
    take = [],
    rinse = []
  for (let i = 0; i < 120 && !s.served; i++) {
    const [id, line] = guide(s)
    if (
      id == null ||
      line.includes('等预订客') ||
      line.includes('冲洗中') ||
      line.includes('自动搅打中')
    ) {
      tick(s, 0.5)
      continue
    }
    const h = line.startsWith('右键') ? 1 : 0
    if ([10, 11, 12].includes(id)) {
      if (s.hands[h]) parked.push(s.hands[h].label.n)
      else take.push(s.slots[id].label.n)
    }
    if (id === '搅拌机' && s.blender.dirty) rinse.push(h)
    act(s, id, h)
    tick(s, s.open ? 1.875 : s.blender.flow ? 1 : 0.4)
    if (parked.length === 2 && id === 11 && !take.length)
      s = unpackSave(packSave(s))
  }
  assert.deepEqual(parked, [1, 2, 3])
  assert.deepEqual(take, parked)
  assert.deepEqual(rinse, [1, 1, 1, 1])
  assert.equal(s.served, 4)
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.ledger.flows.售茶, 4800)
})
test('右排不够放时不覆盖杯子，坏掉的暂存原料不会被下一张签跳过', () => {
  const s = firstBase()
  act(s, '取杯', 1)
  act(s, 10, 1)
  assert.notEqual(guide(s)[0], 10)
  assert.notEqual(guide(s)[0], 11)
  act(s, 10, 1)
  act(s, 3, 1)
  assert.equal(guide(s)[0], 10)
  act(s, 10, 0)
  assert.equal(focusTicket(s).n, 2)
  s.slots[10].tainted = true
  assert.equal(focusTicket(s).n, 1)
})
test('核单期间才会化的首杯，提袋后右手 E 精准换杯，余下三杯仍可寄放', () => {
  const s = bookedShop()
  tick(s, 1)
  const o = s.book.queue[0]
  s.bays.甲位.cups = s.printer.roll.splice(0).map((l) => ({
    label: l,
    tea: 150,
    ice: 3,
    sugar: 1,
    fruit: true,
    hits: 4,
    blended: true,
    lid: true,
    until: o.pickupAt + 90,
    slushUntil: o.pickupAt + (l.n === 1 ? 2 : 22),
  }))
  const [bay, hint] = guide(s)
  assert.match(hint, /冰沙会化/)
  act(s, bay, 1)
  assert.match(guide(s)[1], /按 E 取出第 1 杯/)
  act(s, '袋内取放', 1)
  assert.equal(s.hands[0].label.n, 1)
  assert.equal(guide(s)[0], bay)
  act(s, bay, 1)
  assert.equal(guide(s)[0], '倒掉')
  act(s, '倒掉', 0)
  assert.deepEqual(
    s.bays[bay].cups.map((c) => c.label.n),
    [2, 3, 4],
  )
  assert.equal(s.printer.roll[0].n, 1)
})

function fourBases(h) {
  const s = bookedShop()
  tick(s, 2)
  for (let n = 0; n < 4; n++) {
    for (const id of ['取杯', '标签机', '加瓜', 1, '茶阀']) act(s, id, 1 - h)
    tick(s, 1.875)
    for (const id of ['茶阀', 1, '糖泵']) act(s, id, 1 - h)
    if (n < 3) act(s, 10 + n, 1 - h)
  }
  tick(s, 30)
  act(s, '冰斗', h)
  return s
}

for (const h of [0, 1])
  test(
    (h ? '右' : '左') + '手持斗，三斗扫完四杯，读档后从未加满的杯子接着扫',
    () => {
      let s = fourBases(h)
      const use = (id) => {
        const [target, line] = guide(s)
        if (id === '手中加冰') assert.ok(line.startsWith(h ? 'E' : 'Q'), line)
        else {
          assert.equal(target, id, line)
          assert.ok(line.startsWith(h ? '右键' : '左键'), line)
        }
        act(s, id, h)
      }
      use('加冰')
      use('手中加冰')
      use(10)
      s = unpackSave(packSave(s))
      for (const id of ['加冰', 10, 11, '加冰', 11, 12, '冰斗']) use(id)
      assert.equal(s.ice.bin, 0)
      assert.equal(s.ledger.wasteIce || 0, 0)
      assert.equal(s.hands[h], null)
      assert.equal(guide(s)[0], '搅拌机')
    },
  )
test('右排有污染或错单，停止推荐扫杯', () => {
  const s = fourBases(1)
  act(s, '加冰', 1)
  act(s, '手中加冰', 1)
  assert.equal(guide(s)[0], 10)
  s.slots[11].tainted = true
  assert.equal(guide(s)[0], '冰斗')
  s.slots[11].tainted = false
  s.slots[11].label.id++
  assert.equal(guide(s)[0], '冰斗')
})
test('四杯同袋在开打前核算冰量，换冰保留原料和杯签', () => {
  const s = bookedShop()
  tick(s, 20)
  for (let i = 0; i < 4; i++) {
    for (const id of ['取杯', '标签机', '加瓜', 1, '茶阀']) act(s, id, 0)
    tick(s, 1.875)
    for (const id of ['茶阀', 1, '糖泵']) act(s, id, 0)
    tick(s, 0.5)
    if (i < 3) act(s, 10 + i, 0)
  }
  assert.equal(guide(s)[0], '加冰')
  s.ice.binAges = Array(12).fill(60)
  assert.equal(guide(s)[0], '撤冰清洗')
  for (const change of [
    (x) => (x.ice.reserve = 11),
    (x) => (x.ice.reserveAges = [45]),
    (x) => x.ice.binAges.pop(),
    (x) => x.ice.binAges.fill(10),
    (x) => (x.slots[11].ice = true),
    (x) => (x.maker = { on: true, progress: 0 }),
  ]) {
    const t = structuredClone(s)
    change(t)
    assert.notEqual(guide(t)[0], '撤冰清洗')
  }
  act(s, '撤冰清洗', 1)
  assert.equal(guide(s)[0], '制冰机')
  act(s, '制冰机', 1)
  tick(s, 3)
  act(s, '加冰', 1)
  assert.equal(guide(s)[0], '加冰')
  assert.equal(s.ledger.wasteIce, 12)
  assert.equal(s.hands[0].label.n, 4)
  assert.deepEqual(
    s.slots.slice(10, 13).map((c) => c.label.n),
    [1, 2, 3],
  )
})
for (const start of [0, 1])
  test('喷头冰沙双手轮换，接杯前读档，核单交齐 · 首杯手' + start, () => {
    let s = bookedShop()
    act(s, '加装洗缸', 0)
    tick(s, 22)
    for (let i = 0; i < 4; i++) {
      for (const id of ['取杯', '标签机', '加瓜', 1, '茶阀']) act(s, id, start)
      tick(s, 1.875)
      for (const id of ['茶阀', 1, '糖泵']) act(s, id, start)
      tick(s, 0.5)
      if (i < 3) act(s, 10 + i, start)
    }
    function run(id, h, n) {
      const [target, text, ticket] = guide(s)
      assert.equal(target, id, text)
      assert.ok(text.startsWith(h ? '右键' : '左键'), text)
      if (n) assert.equal(ticket?.n, n, text)
      act(s, id, h)
      tick(s, 0.2)
    }
    for (let i = 0; i < 3; i++) run('加冰', start)
    for (let i = 0; i < 4; i++) {
      const h = (i + start) % 2,
        n = i || 4
      run('搅拌机', h)
      tick(s, 0.8)
      if (i < 3) {
        const late = structuredClone(s)
        tick(late, 4)
        assert.equal(guide(late)[0], '搅拌机')
        run(10 + i, 1 - h, i + 1)
        for (let j = 0; j < 3; j++) run('加冰', 1 - h, i + 1)
        s = unpackSave(packSave(s))
      }
      tick(s, s.blender.until - s.time + 0.01)
      run('搅拌机', h, n)
      tick(s, 0.8)
      run('封杯', h, i < 3 ? n : null)
      run('甲位', h, i < 3 ? n : null)
      tick(s, 2)
    }
    tick(s, 5)
    assert.equal(s.served, 4)
    assert.equal(s.ledger.autoRinses, 4)
  })
test('自动接杯架接管搅打中的空杯，下一杯备好后取成品，不抢阿满的任务', () => {
  let s = firstBase()
  s.money += 60
  act(s, '加装洗缸', 1)
  act(s, '接杯架', 1)
  for (const id of ['取杯', '标签机', '加瓜', 1, '茶阀']) act(s, id, 1)
  tick(s, 1.875)
  for (const id of ['茶阀', 1, '糖泵', 10]) act(s, id, 1)
  tick(s, 20)
  act(s, '搅拌机', 0)
  tick(s, 1)
  assert.equal(guide(s)[0], '接杯架')
  act(s, '接杯架', 0)
  assert.equal(guide(s)[0], 10)
  act(s, 10, 1)
  for (let i = 0; i < 3; i++) {
    assert.equal(guide(s)[0], '加冰')
    act(s, '加冰', 1)
  }
  s = unpackSave(packSave(s))
  tick(s, 5.5)
  assert.equal(guide(s)[0], '接杯架')
  const withStaff = structuredClone(s)
  act(withStaff, '请店员', 0)
  act(withStaff, '店员装袋', 0)
  act(withStaff, 11, 1)
  act(withStaff, '接杯区域', 1)
  assert.match(guide(withStaff)[1], /阿满/)
  act(s, '接杯架', 0)
  assert.equal(guide(s)[0], '封杯')
  act(s, '封杯', 0)
  assert.equal(guide(s)[0], '甲位')
})

test('已加三份冰也看实际冰龄，刚好赶不上核单时算入等候期间继续化掉的冰', () => {
  const s = fourBases(1)
  act(s, '冰斗', 1)
  const c = s.hands[0]
  s.ice.binAges = [22, 22, 22]
  for (let i = 0; i < 3; i++) act(s, '加冰', 0)
  const order = s.book.queue[0]
  order.pickupAt = s.time + 41
  const end = order.pickupAt + 3
  const later = unpackSave(packSave(s))
  assert.match(guide(s)[1], /约 3 秒后/)
  act(s, '搅拌机', 0)
  tick(s, 6)
  assert.ok(s.blender.mix.slushUntil < end)
  tick(later, 3)
  assert.equal(guide(later)[0], '搅拌机')
  act(later, '搅拌机', 0)
  tick(later, 6)
  assert.ok(later.blender.mix.slushUntil > end)
  assert.equal(c.iceAt[0], later.blender.mix.iceAt[0])
})

test('双手端冰沙时旧冰不能先打，跟单换手，不劝倒掉还能后打的杯子', () => {
  const s = fourBases(1)
  act(s, '冰斗', 1)
  act(s, 10, 1)
  s.ice.binAges = [45, 45, 45]
  for (const h of [0, 1]) for (let i = 0; i < 3; i++) act(s, '加冰', h)
  const [id, hint, label] = guide(s)
  assert.equal(id, '搅拌机')
  assert.match(hint, /右键.*冰足/)
  assert.equal(label.n, s.hands[1].label.n)
  assert.equal(s.hands[0].ice, 3)
})

test('首杯冰碴换次序，四杯不换料，按跟单从右排取新杯直到入袋收款', () => {
  let s = fourBases(1)
  act(s, '冰斗', 1)
  s.ice.binAges = [45, 45, 45]
  for (let i = 0; i < 3; i++) act(s, '加冰', 0)
  const history = []
  for (let i = 0; i < 180 && !s.served; i++) {
    const [id, hint] = guide(s)
    const h = hint.startsWith('右键') ? 1 : 0
    if (
      id == null ||
      hint.includes('自动搅打中') ||
      hint.includes('冲洗中') ||
      hint.includes('等接杯') ||
      hint.includes('自动合盖')
    ) {
      tick(s, 0.2)
      continue
    }
    history.push([id, h, hint])
    assert.notEqual(id, '倒掉', JSON.stringify(history.slice(-5)))
    act(s, id, h)
    if (history.length === 5) s = unpackSave(packSave(s))
    tick(s, s.blender.flow ? 0.95 : 0.1)
  }
  assert.equal(s.served, 4, JSON.stringify(history.slice(-8)))
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.ledger.flows.售茶, 4800)
})
