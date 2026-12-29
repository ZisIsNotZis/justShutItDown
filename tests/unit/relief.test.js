import test from 'node:test'
import assert from 'node:assert/strict'
import { room, asSeat, command } from '../../src/coop.js'
import { reliefHint, takeShift, handDeadline } from '../../src/relief.js'
import { tick, operate } from '../../src/shop.js'
import { cup } from '../../src/prep.js'

for (const seat of [0, 1]) {
  test('第' + (seat + 1) + '席在原位接回捣棒，洗手收摊，次日不复制工具', () => {
    let s = room()
    const use = (id, h = 0) => command(s, seat, { id, h })
    command(s, 1 - seat, { id: '捣棒', h: 0 })
    asSeat(s, 1 - seat, () => (s.clean.hands[1] = true))
    const start = s.positions[1 - seat]
    const take = () => asSeat(s, seat, () => takeShift(s, seat))
    assert.match(take(), /走近/)
    s.positions[seat].x = 0
    assert.match(use('打烊'), /捣棒/)
    assert.equal(take(), undefined)
    assert.equal(s.positions[seat], start)
    s = room(JSON.parse(JSON.stringify(s)))
    asSeat(s, seat, () => {
      assert.equal(s.hands[0].tool, '捣棒')
      assert.equal(s.clean.hands[1], true)
      assert.deepEqual(s.partner.hands, [null, null])
      assert.equal(reliefHint(s, seat), '')
    })
    use('捣棒')
    assert.match(use('打烊'), /洗手/)
    use('清洗站', 1)
    use('打烊')
    assert.equal(s.phase, 'closed')
    use('次日')
    assert.equal(s.day, 2)
    assert.equal(s.history[0].reliefs, 1)
    assert.deepEqual(s.partner.hands, [null, null])
    assert.deepEqual(s.hands, [null, null])
  })
}
test('离线时正在接奶排糖，收手后原料与期限跟杯，只能空手洗净接班', () => {
  const s = room()
  s.positions[0].x = 0.3
  asSeat(s, 1, () => {
    operate(s, '鲜奶', 1)
    s.hands[0] = cup()
    operate(s, '鲜奶', 0)
    operate(s, '糖泵', 0)
  })
  const until = s.kitchen.milkUntil
  assert.match(takeShift(s, 0), /出料/)
  tick(s, 0.65)
  assert.match(takeShift(s, 0), /出料/)
  tick(s, 0.65)
  s.hands[0] = cup()
  assert.match(takeShift(s, 0), /腾空/)
  s.hands[0] = null
  s.clean.hands[1] = true
  assert.match(takeShift(s, 0), /洗净/)
  s.clean.hands[1] = false
  assert.equal(takeShift(s, 0), undefined)
  assert.equal(s.hands[0].milk, 130)
  assert.equal(s.hands[0].sugar, 1)
  assert.equal(s.hands[0].until, until)
  assert.equal(s.syrup.left, 19)
  assert.equal(s.kitchen.milk, 650)
  assert.match(takeShift(s, 0), /收好/)
})
test('离柜奶和袋中临期杯同抢时间，先报能挽救的最急一杯，作废后提醒送奶', () => {
  let s = room()
  const c = {
    ...cup(),
    tea: 300,
    lid: true,
    label: { id: 5, n: 2, qty: 4, drink: 'melon' },
    until: 12,
  }
  s.partner.hands = [
    { tool: '奶盒', through: 2, exposed: 76 },
    {
      tool: '打包袋',
      cups: [{ ...cup(), tea: 380, until: 20 }, c],
      sealed: true,
    },
  ]
  assert.match(reliefHint(s, 0), /右手 #5-2.*12 秒后杯料到期/)
  tick(s, 4)
  s = room(JSON.parse(JSON.stringify(s)))
  assert.match(reliefHint(s, 0), /8 秒后杯料到期/)
  s.partner.hands[1].cups[1].label.void = true
  assert.match(reliefHint(s, 0), /左手奶盒.*10 秒后离柜超时/)
  tick(s, 10)
  assert.match(reliefHint(s, 0), /右手杯.*6 秒后杯料到期/)
})
test('交付前分别看顾客、泡沫与冰沙，保留原始截止时刻', () => {
  const s = room()
  const c = {
    ...cup(),
    lid: true,
    until: 100,
    label: { id: 7, n: 1, qty: 1, drink: 'foam' },
    foamUntil: 10,
  }
  s.book.queue.push({ id: 7, due: 7 })
  assert.match(handDeadline(s, [c]), /7 秒后顾客离开/)
  s.book.queue[0].due = 50
  assert.match(handDeadline(s, [c]), /10 秒后消泡/)
  c.label.drink = 'slush'
  c.slushUntil = 9
  assert.match(handDeadline(s, [c]), /9 秒后冰沙化开/)
  assert.equal(c.until, 100)
})
test('无日期旧档的第二席和袋中茶只补一次日期，有日期的瓜不延长', () => {
  const s = room()
  s.time = 20
  s.partner.hands = [
    { tool: '瓜盆', count: 2 },
    {
      tool: '打包袋',
      cups: [{ tea: 150 }, { tea: 50, fruit: true, until: 21 }],
    },
  ]
  const t = room(JSON.parse(JSON.stringify(s)))
  t.time = 30
  const u = room(JSON.parse(JSON.stringify(t)))
  assert.deepEqual(u.partner.hands[0].dates, [260, 260])
  assert.deepEqual(
    u.partner.hands[1].cups.map((c) => c.until),
    [380, 21],
  )
})
test('未封口冰沙也会化，已经化开的杯不抢另一只手的抢救提示', () => {
  const s = room()
  const hands = [
    { ...cup(), slushUntil: 2, until: 4 },
    { ...cup(), until: 8 },
  ]
  assert.match(handDeadline(s, hands), /左手杯 · 2 秒后冰沙化开/)
  s.time = 3
  assert.match(handDeadline(s, hands), /右手杯 · 5 秒后杯料到期/)
})

import { pearlDeadline } from '../../src/drinks.js'
import { cubeLife } from '../../src/cup-ice.js'
test('接班先救仍有用的冰，跳过斗里空格、已化水和过期奶', () => {
  const s = room()
  s.time = cubeLife + 3
  const hands = [
    { tool: '定量奶壶', count: 2, until: s.time - 1 },
    { tool: '冰斗', count: 3, iceAt: [null, 0, 13, 9] },
  ]
  assert.match(handDeadline(s, hands), /右手冰斗 · 6 秒后有冰化水/)
  hands[1] = { tool: '冰桶', count: 2, iceAt: [0, 15] }
  assert.match(handDeadline(s, hands), /右手冰桶 · 12 秒后有冰化水/)
  hands[0].until = s.time + 2
  assert.match(handDeadline(s, hands), /左手奶壶 · 2 秒后奶到期/)
  hands[0].count = 0
  assert.match(handDeadline(s, hands), /右手冰桶/)
})
test('原位接回分茶壶与珍珠勺，休息、接班和存读档不延长余期', () => {
  const s = room()
  s.positions[0].x = 0.2
  const spoon = { tool: '珍珠勺', end: 0, count: 1 }
  s.time = pearlDeadline(spoon) - 6
  s.partner.hands = [spoon, { tool: '分茶壶', tea: 240, until: s.time + 12 }]
  assert.match(reliefHint(s, 0), /左手珍珠勺 · 6 秒后珍珠到期/)
  assert.equal(takeShift(s, 0), undefined)
  const u = room(JSON.parse(JSON.stringify(s)))
  u.time += 7
  assert.match(handDeadline(u, u.hands), /右手分茶壶 · 5 秒后茶到期/)
  u.hands[1].tea = 0
  assert.match(handDeadline(u, u.hands), /珍珠勺 · 送洗/)
})
