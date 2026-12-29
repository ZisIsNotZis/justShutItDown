import { yieldPeak } from '../../src/motion-grid.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { cup, pads } from '../../src/prep.js'
import { staffAlert } from '../../src/staff.js'
import { room, command } from '../../src/coop.js'
import { tasks } from '../../src/hygiene.js'
import { closingGuide } from '../../src/closing-guide.js'
import { overnight } from '../../tools/scrap-fixture.mjs'
import { scrapPad } from '../../src/scrap-run.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function until(s, done) {
  for (let i = 0; i < 500 && !done(); i++) tick(s, 0.1)
  assert.ok(done(), JSON.stringify(s.staff))
}
test('隔夜四杯跨前后台，两手带回，回收途中存读档，工牌不虚算交杯', () => {
  let s = overnight()
  assert.ok(!s.history[0].cupWaste)
  act(s, '动线屏', 0)
  act(s, '店员收废杯', 0)
  until(s, () => s.staff.hands.every(Boolean))
  assert.ok(tasks(s).some((t) => t.includes('废杯')))
  assert.ok(!s.ledger.cupWaste)
  s = reload(s)
  until(s, () => s.ledger.staffDiscarded === 1)
  assert.equal(s.staff.dirty[0], true)
  assert.equal(s.ledger.wasteTea, 200)
  s = reload(s)
  until(s, () => s.ledger.staffDiscarded === 4 && !s.staff.dirty.some(Boolean))
  assert.equal(s.staff.served, 0)
  assert.equal(s.monitor.current.service.first, undefined)
  assert.equal(s.ledger.handRinses, 2)
  assert.equal(s.ledger.wasteTea, 800)
  assert.deepEqual(s.slots.filter(Boolean), [cup()])
  assert.ok(!s.staff.scrapTrip)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  assert.equal(s.history[0].staffDiscarded, 4)
  assert.deepEqual(s.history[0].cupWaste.groups.隔夜, { count: 4, tea: 800 })
  act(s, '次日', 0)
  act(s, '请店员', 1)
  assert.equal(s.staff.clearCups, true)
  assert.equal(s.staff.scrapTrip, undefined)
})
test('有效签污染杯倒掉时补印一次，单纯废签、可返工和空杯均留下', () => {
  const s = fresh()
  for (const id of ['请店员', '店员收废杯', '接单开关', '接单开关'])
    act(s, id, 0)
  tick(s, 1)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  assert.ok(s.hands[0].label)
  s.hands[0].tainted = true
  s.hands[0].tea = 65
  act(s, 8, 0)
  s.slots[4] = {
    ...cup(),
    tea: 55,
    label: { void: true, id: 19, n: 1, drink: 'melon' },
  }
  s.slots[5] = { ...cup(), tea: 45 }
  s.slots[6] = cup()
  tick(s, 18)
  assert.equal(s.printer.roll.length, 1)
  assert.equal(s.ledger.cupWaste.groups.污染.count, 1)
  assert.equal(s.ledger.wasteTea, 65)
  assert.ok(s.slots[4] && s.slots[5] && s.slots[6])
})
test('途中换杯重新判断，伙伴停收后只倒手里这只，手脏时不再取第二杯', () => {
  const s = room(overnight())
  s.positions[0].x = -3.97
  s.positions[1].x = -3.07
  command(s, 0, { id: '店员收废杯', h: 0 })
  tick(s, 0.3)
  const i = s.staff.target
  assert.equal(s.staff.task, '取废杯')
  const good = { ...cup(), tea: 99 }
  s.slots[i] = good
  until(s, () => s.staff.scrapTrip)
  assert.match(command(s, 1, { id: '店员收废杯', h: 1 }), /停/)
  tick(s, 20)
  assert.equal(s.ledger.staffDiscarded, 1)
  assert.equal(s.slots[i], good)
  assert.equal(s.ledger.handRinses, 1)
})
test('收班双手跑回收，阀下出茶或机器未松夹不能抽走', () => {
  const s = overnight()
  s.slots[1] = s.slots[3]
  s.slots[3] = null
  s.open = true
  assert.equal(scrapPad(s, 1), false)
  s.open = false
  s.shaker = { jobs: { 4: {} } }
  assert.equal(scrapPad(s, 4), false)
  delete s.shaker
  for (const h of [0, 1]) {
    const [id] = closingGuide(s)
    assert.ok(scrapPad(s, id))
    act(s, id, h)
  }
  assert.equal(closingGuide(s)[0], '倒掉')
  act(s, '倒掉', 0)
  assert.equal(closingGuide(s)[0], '倒掉')
})
test('好茶和坏杯各拿一手时先倒坏杯，另一手的茶留着', () => {
  const s = fresh()
  const keep = { ...cup(), tea: 100 }
  s.hands = [keep, { ...cup(), tea: 50, tainted: true }]
  const [id, hint] = closingGuide(s)
  assert.equal(id, '倒掉')
  assert.match(hint, /^右键/)
  act(s, id, 1)
  assert.equal(s.hands[0], keep)
  assert.equal(s.ledger.wasteTea, 50)
})
test('两席独立移动，只有回收口挡路才喊对应席，让开后取消喊话并结清', () => {
  for (const x of [-3.97, -2.72])
    for (const y of [-2.04, -1.1]) {
      const s = room(overnight())
      act(s, '店员收废杯', 0)
      s.positions[0].x = x
      s.positions[1].x = y
      s.partner.hands[0] = s.slots[3]
      s.slots[3] = null
      tick(s, 32, s.positions, true)
      if (x === -3.97) {
        assert.equal(s.staff.yieldSeat, 0)
        assert.match(staffAlert(s, s.staff, 0), /^你这边.*回收口/)
        assert.match(staffAlert(s, s.staff, 1), /^1 号位.*回收口/)
        assert.equal(s.ledger.staffDiscarded, undefined)
        s.positions[0].x = -2.72
        tick(s, 0.2, s.positions, true)
        assert.equal(s.staff.yieldSeat, undefined)
        tick(s, 32, s.positions, true)
      }
      assert.equal(s.ledger.staffDiscarded, 3)
      assert.equal(s.ledger.wasteTea, 600)
      assert.equal(s.ledger.handRinses, 2)
    }
})
test('最后一只前排或后排坏杯被挡，指出席位，障碍换成员工或物品时不再点名', () => {
  for (const index of [3, 21]) {
    const s = room(overnight())
    act(s, '店员收废杯', 0)
    act(s, '动线屏', 0)
    s.slots = s.slots.map((c, i) => (i === index ? c : null))
    s.positions[1] = { x: pads[index][0], z: index === 3 ? 1.12 : 2.24 }
    tick(s, 2, s.positions, true)
    assert.match(staffAlert(s), index === 3 ? /^2 号位.*前排/ : /^2 号位.*后排/)
    const peak = yieldPeak(s.monitor.current)
    assert.match(peak.label, /2号位/)
    tick(s, 1, [...s.positions, { ...s.positions[1] }], true)
    assert.deepEqual(yieldPeak(s.ledger.motion), peak)
    assert.deepEqual(yieldPeak(s.monitor.current), peak)
    assert.equal(s.staff.yieldSeat, undefined)
    assert.ok(s.slots[index])
    tick(s, 25, [s.positions[0]])
    assert.equal(s.ledger.staffDiscarded, 1)
  }
})

test('回收口朝四面站，照员工喊的方向挪开，恢复收杯。手里有杯不催按键', () => {
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const s = overnight()
    const pose = { x: -3.97, z: 1.54, yaw }
    act(s, '店员收废杯', 0)
    tick(s, 32, pose)
    assert.equal(s.ledger.staffDiscarded, undefined)
    assert.equal(s.ledger.motion, undefined)
    const key = s.staff.yieldKey
    assert.match(staffAlert(s), /你这边按 [AD] 让一步/)
    s.hands[0] = cup()
    tick(s, 0.2, pose)
    assert.equal(s.staff.yieldKey, undefined)
    s.hands[0] = null
    const d = key === 'A' ? -0.9 : 0.9
    pose.x += d * Math.cos(yaw)
    pose.z -= d * Math.sin(yaw)
    tick(s, 6, pose)
    assert.equal(s.ledger.staffDiscarded, 2)
    assert.equal(s.staff.yieldSeat, undefined)
  }
})
