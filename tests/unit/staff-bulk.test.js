import { command, room } from '../../src/coop.js'
import { moveStation } from '../../src/layout.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { earned, open } from '../../tools/sim/simulate-office.mjs'
import { act, tick, restore } from '../../src/shop.js'
function start(mode) {
  const s = earned()
  open(s)
  for (const id of ['动线屏', '请店员', '店员装袋', '接杯区域']) act(s, id, 0)
  if (mode === 2) act(s, '接杯区域', 0)
  return s
}
function fill(s, n) {
  for (let i = 3; i <= 7 && n < 100; i++) {
    if (s.slots[i]) continue
    act(s, '取杯', 0)
    Object.assign(s.hands[0], {
      tea: 300,
      hits: 4,
      fruit: true,
      until: s.time + 150,
    })
    act(s, '标签机', 0)
    act(s, i, 0)
    n++
  }
  return n
}
function run(mode, refill, rear = false) {
  let s = start(mode),
    n = 0
  if (rear) {
    moveStation(s, '加冰')
    moveStation(s, '后台')
  }
  if (refill === 'staff') act(s, '店员补冰', 0)
  const startTime = s.time
  let pairs = 0,
    trips = 0,
    manual = 0
  while (s.time < 1500 && s.served < 100) {
    if (refill === true && !s.ice.bin && s.ice.reserve) {
      act(s, '制冰机', 0)
      act(s, '加冰', 0)
    }
    n = fill(s, n)
    const double = () => s.staff.hands.every((c) => c?.fruit)
    const before = double()
    const carrying = () => s.staff.hands.some((c) => c?.label)
    const bags = () => s.staff.hands.some((c) => c?.tool === '打包袋')
    const loaded = carrying(),
      bag = bags()
    tick(s, 0.1)
    if (!loaded && carrying()) trips++
    if (!bag && bags()) manual++
    if (!before && double()) {
      pairs++
      if (pairs === 1) s = restore(JSON.parse(JSON.stringify(s)))
    }
  }
  console.log({
    mode,
    rear,
    refill,
    seconds: (s.time - startTime).toFixed(1),
    metres: s.staff.walked.toFixed(2),
    pairs,
    refills: s.staff.refills,
    iceLeft: s.ice.bin,
    ice: s.monitor.current.distances[1].toFixed(2),
  })
  if (refill === 'staff') {
    assert.ok(s.staff.refills > 0)
    assert.ok(s.staff.iceMoved <= s.staff.refills * 12)
    assert.ok(s.staff.iceMoved - s.ice.bin <= 100)
  }
  assert.equal(s.monitor.current.buckets ?? 0, s.staff.refills ?? 0)
  if (refill !== true)
    assert.equal(
      (s.monitor.current.directIce ?? 0) + (s.staff.iceMoved ?? 0) - s.ice.bin,
      100,
    )
  assert.equal(s.monitor.current.trips.starts, trips)
  assert.equal(s.monitor.current.trips.pairs, pairs)
  assert.equal(s.monitor.current.trips.manual, manual)
  assert.equal(s.monitor.current.trips.opened, 0)
  assert.equal(s.served, 100)
  assert.equal(s.staff.packed, 100)
  assert.equal(s.monitor.current.cups, 100)
  const areas = Object.values(s.monitor.current.work.rows)
  assert.ok(areas.length <= 10)
  assert.ok(areas.every(r => r.seconds >= r.blocked && r.blocked >= 0))
  assert.ok(Math.abs(areas.reduce((n,r) => n + r.metres, 0) - s.staff.walked) < 1e-6)
  assert.ok(Math.abs(areas.reduce((n,r) => n + r.seconds, 0) - (s.time - startTime - 0.1)) < 1e-6)
  assert.deepEqual(s.ledger.motion.work, s.monitor.current.work)
  assert.equal(s.ledger.flows.打包袋, -625)
  assert.equal(s.ledger.flows.售茶, 70000)
  assert.equal(Object.values(s.ledger.groups)[0].bags, 25)
  act(s, '动线留样', 0)
  assert.equal(s.monitor.reference.cups, 100)
  return s
}
test('百杯年会同样左排连续补杯，双手利用已放好的袋子省路', () => {
  for (const refill of [false, true, 'staff']) {
    const one = run(1, refill),
      two = run(2, refill)
    assert.ok(two.time < one.time)
    assert.ok(two.staff.walked < one.staff.walked)
  }
})
test('同一截止时间先收余期短的，半途撤袋先放回一杯再取袋', () => {
  const s = start(2)
  fill(s, 95)
  s.slots[7].until = s.time + 65
  act(s, '打包袋', 0)
  act(s, '甲位', 0)
  for (let i = 0; i < 95 && !s.staff.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[1].label.n, 5)
  assert.equal(s.staff.hands[0].label.n, 1)
  act(s, '甲位', 0)
  act(s, '打包袋', 0)
  for (let i = 0; i < 120 && s.staff.task !== '腾手放杯'; i++) tick(s, 0.1)
  assert.equal(s.staff.task, '腾手放杯')
  tick(s, 47)
  assert.equal(s.staff.packed, 5)
  assert.equal(s.served, 4)
  assert.equal(s.ledger.flows.打包袋, -50)
})
test('后台冰台也能找到并补满', () => {
  const direct = run(2, false, true),
    staff = run(2, 'staff', true)
  assert.ok(direct.time < staff.time)
})
test('员工提桶时不能重复取桶，读档后暂停仍放完冰，移台后走新位置', () => {
  let s = room(start(2))
  fill(s, 95)
  act(s, '店员补冰', 0)
  for (let i = 0; i < 100 && !s.staff.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[0].count, 12)
  s = room(JSON.parse(JSON.stringify(s)))
  for (const seat of [0, 1])
    assert.match(command(s, seat, { id: '制冰机', h: 0 }), /冰桶已取走/)
  act(s, '请店员', 0)
  moveStation(s, '加冰')
  moveStation(s, '后台')
  tick(s, 15)
  assert.equal(s.staff.refills, 1)
  assert.equal(s.staff.iceMoved, 12)
  assert.equal(s.monitor.current.stations.加冰, '后台')
  assert.equal(s.ice.bin, 11)
  assert.equal(s.ice.reserve, 12)
  assert.equal(s.staff.packed, 1)
  assert.deepEqual(s.staff.hands, [null, null])
})
test('两杯不搬桶，三杯遇搭档持桶走后门，不等空桶', () => {
  for (const peer of [true, false]) {
    const s = room(start(1))
    act(s, '店员补冰', 0)
    fill(s, peer ? 97 : 98)
    if (peer) command(s, 1, { id: '制冰机', h: 1 })
    tick(s, 15)
    assert.equal(s.staff.refills, undefined)
    assert.ok(s.staff.packed >= 1)
    if (peer) assert.equal(s.partner.hands[1].count, 12)
  }
})
test('末单提桶后超时，先退冰再退废杯，净冰盒不用重洗', () => {
  const s = start(1)
  act(s, '店员补冰', 0)
  fill(s, 95)
  for (let i = 0; i < 100 && !s.staff.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[0].count, 12)
  s.book.queue[0].due = s.time + 0.1
  tick(s, 10)
  assert.equal(s.ice.reserve, 24)
  assert.equal(s.ice.bin, 0)
  assert.ok(!s.ice.used)
  assert.ok(s.slots[8].label.void)
  assert.deepEqual(s.staff.hands, [null, null])
  assert.equal(s.monitor.current.buckets, 1)
  assert.equal(s.staff.iceMoved, undefined)
})
test('前台被占时不把空手占成冰桶，后门给杯子直接加冰', () => {
  const s = start(2)
  fill(s, 95)
  act(s, '店员补冰', 0)
  tick(s, 20, [{ x: 1.1, z: 1.12 }])
  assert.ok(s.staff.packed >= 1)
  assert.equal(s.staff.refills, undefined)
  assert.equal(s.staff.iceMoved, undefined)
  assert.ok(s.ice.reserve < 24)
  assert.equal(s.ice.bin, 0)
})
test('第 93 杯被提走，另装完整一批，等搭档放回半袋再收尾', () => {
  for (const count of [1, 2, 3]) {
    let s = room(start(2)),
      n = 0,
      held = false
    act(s, '店员补冰', 0)
    while (s.time < 1100) {
      n = fill(s, n)
      tick(s, 0.1)
      if (!held && s.staff.packed === 92 + count) {
        const id = Object.keys(s.bays).find(
          (k) => s.bays[k]?.cups.length === count,
        )
        assert.ok(id)
        command(s, 1, { id, h: 1 })
        assert.equal(s.partner.hands[1].cups.length, count)
        held = true
        s = room(JSON.parse(JSON.stringify(s)))
      }
      if (held && s.served === 96 && s.staff.task.includes('那袋放回')) break
    }
    assert.equal(s.served, 96)
    assert.match(s.staff.task, /那袋放回/)
    assert.equal(s.staff.packed, 96 + count)
    assert.equal(s.slots.slice(3, 8).filter(Boolean).length, 4 - count)
    assert.equal(s.ledger.flows.打包袋, -625)
    command(s, 1, { id: '乙位', h: 1 })
    tick(s, 50)
    assert.equal(s.served, 100)
    assert.equal(s.staff.packed, 100)
    assert.equal(s.ledger.flows.打包袋, -625)
    assert.equal(s.ledger.flows.售茶, 70000)
    assert.equal(Object.values(s.ledger.groups)[0].bags, 25)
    assert.equal(s.book.queue.length, 0)
  }
})
