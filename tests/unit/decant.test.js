import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { room, command, asSeat, pourSignals } from '../../src/coop.js'
import { tiltSlope } from '../../src/decant-view.js'
function setup(s = fresh()) {
  s.hands[0] = { ...cup(), tea: 400, until: 100 }
  s.slots[3] = { ...cup(), fruit: true, hits: 4, until: 150 }
  return s
}
test('纯茶注入果底，持杯和目标杯的标签独立，分帧与整步等量，最早期限保留', () => {
  for (const hz of [10, 30, 60, 144]) {
    const s = setup()
    s.hands[0].label = { id: 2 }
    s.slots[3].label = { id: 1 }
    for (let j = 0; j < hz; j++) {
      tick(s, 1 / hz)
      act(s, '分茶3', 0, 1 / hz)
    }
    const t = restore(JSON.parse(JSON.stringify(s)))
    tick(t, 1)
    assert.ok(Math.abs(t.hands[0].tea - 240) < 1e-7)
    assert.ok(Math.abs(t.slots[3].tea - 160) < 1e-7)
    assert.equal(t.slots[3].until, 100)
    assert.equal(t.slots[3].label.id, 1)
    assert.equal(t.hands[0].label.id, 2)
  }
})
test('容积止流，混合物、脏手、过期和封杯不倒，移开目标不再扣茶', () => {
  const s = setup()
  s.slots[3].tea = 395
  act(s, '分茶3', 0)
  assert.equal(s.slots[3].tea, 400)
  assert.equal(s.hands[0].tea, 395)
  for (const bad of [
    { sugar: 1 },
    { milk: 130 },
    { ice: true },
    { fruit: true },
    { lid: true },
    { tainted: true },
    { until: 0 },
  ]) {
    const t = setup()
    Object.assign(t.hands[0], bad)
    act(t, '分茶3', 0)
    assert.equal(t.hands[0].tea, 400)
  }
  for (const bad of [
    { stale: true },
    { lid: true },
    { tainted: true },
    { until: 0 },
  ]) {
    const t = setup()
    Object.assign(t.slots[3], bad)
    act(t, '分茶3', 0)
    assert.equal(t.slots[3].tea, 0)
  }
  const t = setup()
  t.clean.hands[0] = true
  act(t, '分茶3', 0)
  t.clean.hands[0] = false
  act(t, 3, 1)
  act(t, '分茶3', 0)
  assert.equal(t.hands[0].tea, 400)
})
test('联机按实际杯位检查距离，重复帧与搭档抢走杯子都不重复扣料', () => {
  const s = setup(room())
  s.positions[0].x = 3
  const pour = () => command(s, 0, { id: '分茶3', h: 0 })
  assert.match(pour(), /太远/)
  s.positions[0].x = s.positions[1].x = -2
  pour()
  pour()
  command(s, 1, { id: 3, h: 1 })
  tick(s, 0.1)
  pour()
  assert.equal(s.partner.hands[1].tea, 16)
  assert.equal(s.hands[0].tea, 384)
})
test('余量越少越要倾斜，避免倒空时姿态翻转', () => {
  const slopes = [500, 350, 200, 100, 30, 5].map(tiltSlope)
  assert.ok(
    slopes.every((v, i) => Number.isFinite(v) && v > (slopes[i - 1] ?? 0)),
  )
})
test('最后几毫升倒净也保留使用痕迹，隔夜空杯需要回收', () => {
  const s = setup()
  s.hands[0].tea = 2
  act(s, '分茶3', 0)
  assert.equal(s.hands[0].tea, 0)
  assert.equal(s.slots[3].tea, 2)
  act(s, '打烊', 1)
  act(s, '次日', 1)
  assert.match(act(s, '加冰', 0), /隔夜|回收/)
})
test('分茶动作只由主机实扣触发，换杯、断流后不残留，双席视角一致', () => {
  for (const seat of [0, 1]) {
    const s = room(),
      signals = pourSignals()
    asSeat(s, seat, () => setup(s))
    const read = (now) => asSeat(s, 1 - seat, () => signals.read(s, now))
    const run = (now) => signals.run(s, seat, { id: '分茶3', h: 0 }, now)
    s.positions[seat].x = 3
    run(0)
    assert.deepEqual(read(0), [null, null])
    s.positions[seat].x = -2
    run(10)
    assert.deepEqual(read(11), [3, null])
    assert.deepEqual(signals.read(s, 11, seat ? s.partner : s), [3, null])
    s.slots[3] = { ...s.slots[3] }
    assert.deepEqual(read(12), [null, null])
    tick(s, 0.1)
    run(20)
    assert.deepEqual(read(110), [3, null])
    assert.deepEqual(read(230), [null, null])
    assert.equal(s.slots[3].tea, 32)
  }
})
test('两席都能收细茶流，切换手势不重复扣茶，保留距离与杯口检查', () => {
  for (const seat of [0, 1]) {
    const s = room()
    asSeat(s, seat, () => setup(s))
    const pour = (id) => command(s, seat, { id, h: 0 })
    s.positions[seat].x = 3
    assert.match(pour('细倒3'), /太远/)
    s.positions[seat].x = -2
    pour('分茶3')
    pour('细倒3')
    assert.equal(s.slots[3].tea, 16)
    tick(s, 0.1)
    pour('细倒3')
    assert.equal(s.slots[3].tea, 22)
    tick(s, 0.1)
    s.slots[3].lid = true
    assert.match(pour('细倒3'), /封杯/)
    assert.equal(s.slots[3].tea, 22)
  }
})

test('主机拒绝穿过搭档或店员分茶，侧移和身后站人不挡杯口', () => {
  const s = room(),
    signals = pourSignals()
  s.positions[0] = { x: -0.36, z: 1.54 }
  s.hands[0] = { ...cup(), tea: 300 }
  s.slots[0] = cup()
  const run = (peer) => signals.run(s, 0, { id: '分茶0', h: 0 }, 10, peer)
  const front = { x: -0.36, z: 0.94 }
  assert.match(run(front), /搭档挡着/)
  s.staff = front
  assert.match(run(null), /阿满挡着/)
  assert.equal(s.slots[0].tea, 0)
  assert.equal(s.hands[0].tea, 300)
  s.staff = { x: 0, z: 0.94 }
  run({ x: -0.36, z: 2.14 })
  assert.equal(s.slots[0].tea, 16)
})

test('手间倒茶共用容量、流量、保质和分层规则，杯签随杯', () => {
  for (const h of [0, 1]) {
    const s = fresh()
    const a = (s.hands[h] = {
      ...cup(),
      tea: 400,
      until: 120,
      label: { id: 1 },
    })
    const b = (s.hands[1 - h] = {
      ...cup(),
      milk: 130,
      ice: true,
      sugar: 2,
      until: 180,
      label: { id: 2 },
    })
    for (let i = 0; i < 30; i++) {
      tick(s, 0.1)
      act(s, '分茶手中', h)
      act(s, '分茶手中', h)
    }
    assert.equal(b.topTea, 290)
    assert.equal(b.tea, 290)
    assert.equal(b.until, 120)
    assert.equal(a.tea, 110)
    assert.equal(a.label.id, 1)
    assert.equal(b.label.id, 2)
    assert.match(act(s, '分茶手中', 1 - h), /纯茶/)
  }
})
test('手间接茶拒绝脏手、过期、封杯和工具，定量壶到量停流', () => {
  const s = setup()
  const a = s.hands[0]
  s.clean.hands[1] = true
  s.hands[1] = cup()
  assert.match(act(s, '分茶手中', 0), /洗净/)
  s.clean.hands[1] = false
  for (const bad of [
    { lid: true },
    { tainted: true },
    { until: 0 },
    { tool: '打包袋', cups: [] },
  ]) {
    s.hands[1] = { ...cup(), ...bad }
    act(s, '细倒手中', 0)
    tick(s, 0.1)
  }
  assert.equal(a.tea, 400)
  s.jug = { setting: 150 }
  Object.assign(a, { tool: '分茶壶', doseLeft: 150 })
  s.hands[1] = cup()
  for (let n = 0; n < 10; n++) {
    tick(s, 0.1)
    act(s, '分茶手中', 0)
  }
  assert.ok(Math.abs(a.tea - 250) < 1e-7)
  assert.equal(s.jug.clicks, 1)
  assert.ok(Math.abs(s.hands[1].tea - 150) < 1e-7)
})
test('联机手间倒茶换向清除旧流，换同款接杯也立即停显', () => {
  for (const seat of [0, 1]) {
    const s = room(),
      signals = pourSignals()
    const hands = (seat ? s.partner : s).hands
    hands[0] = { ...cup(), tea: 300 }
    hands[1] = cup()
    const run = (h) => signals.run(s, seat, { h, id: '分茶手中' }, 0)
    const read = () => asSeat(s, 1 - seat, () => signals.read(s, 20))
    run(0)
    assert.deepEqual(read(), ['手中', null])
    tick(s, 0.1)
    run(0)
    tick(s, 0.1)
    run(1)
    assert.deepEqual(read(), [null, '手中'])
    hands[0] = { ...hands[0] }
    assert.deepEqual(read(), [null, null])
  }
})
test('联机短倒按接触时间拆分快慢流，手中和台面共享同一壶的时间上限', () => {
  for (const seat of [0, 1]) {
    const s = room()
    s.positions[seat].x = -2
    const hands = seat ? s.partner.hands : s.hands
    hands[0] = { tool: '分茶壶', tea: 1500, until: 90 }
    hands[1] = cup()
    s.slots[3] = cup()
    const pour = (id, contact) => command(s, seat, { id, contact, h: 0 })
    for (const bad of [0, -0.1, 0.101, NaN, Infinity, null, '0.1'])
      assert.match(pour('分茶3', bad), /时长无效/)
    assert.equal(hands[0].tea, 1500)
    pour('分茶3', 0.02)
    pour('细倒3', 0.04)
    pour('分茶手中', 0.09)
    pour('分茶手中', 0.08)
    assert.ok(Math.abs(s.slots[3].tea - 7.2) < 1e-8)
    assert.ok(Math.abs(hands[1].tea - 9.6) < 1e-8)
    tick(s, 0.05)
    pour('细倒手中', 0.1)
    assert.ok(Math.abs(hands[1].tea - 12.6) < 1e-8)
    assert.ok(
      Math.abs(hands[0].tea + hands[1].tea + s.slots[3].tea - 1500) < 1e-8,
    )
  }
})
test('主机每50毫秒一步，五杯每杯全流一秒、细倒一秒，壶底归零', () => {
  const s = room()
  s.positions[0].x = -1.4
  s.hands[0] = { tool: '分茶壶', tea: 1500, until: 90 }
  for (let i = 3; i < 8; i++) {
    s.slots[i] = { ...cup(), fruit: true, hits: 4, until: 120 }
    for (let n = 0; n < 40; n++) {
      tick(s, 0.05)
      for (const contact of [0.016, 0.016, 0.018])
        command(s, 0, { id: (n < 20 ? '分茶' : '细倒') + i, h: 0, contact })
    }
    assert.ok(Math.abs(s.slots[i].tea - 300) < 1e-7)
  }
  assert.equal(s.hands[0].tea, 0)
})
