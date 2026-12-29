import test from 'node:test'
import assert from 'node:assert/strict'
import { resetStations } from '../../src/simulate-prep.js'
import { crewOrder, slushShift, crossShift } from '../../tools/stand-crew.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { staffAlert, standOrder } from '../../src/staff.js'
import { expire } from '../../src/labels.js'
import { guide } from '../../src/guide.js'
function assigned() {
  const s = crewOrder()
  act(s, '接杯区域', 1)
  return s
}
test('右键兼接，左键换排独立。走道有人会喊，挪开才接，读档不重复出杯', () => {
  let s = assigned()
  act(s, '接杯区域', 0)
  assert.equal(s.staff.assignment, 1)
  assert.ok(s.staff.collectStand)
  tick(s, 7, { x: 3.04, z: 2.24 })
  assert.match(staffAlert(s), /让一下/)
  assert.ok(s.blender.cup.blended)
  assert.equal(s.served, 0)
  assert.match(guide(s)[1], /阿满/)
  for (let i = 0; i < 30 && s.blender.cup; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[1].label.drink, 'pearlVelvet')
  assert.ok(s.staff.walked > 0.7)
  assert.equal(s.blender.cup, undefined)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '接杯区域', 1)
  tick(s, 6)
  assert.equal(s.staff.standCups, 1)
  assert.equal(s.staff.served, 1)
  assert.equal(s.ledger.flows.售茶, 1400)
})
test('玩家先拿，阿满不抢回。未排班和暂停时也不擅自取杯', () => {
  const s = crewOrder()
  tick(s, 6)
  assert.ok(s.blender.cup)
  act(s, '接杯区域', 1)
  act(s, '请店员', 0)
  tick(s, 3)
  assert.ok(s.blender.cup)
  act(s, '请店员', 0)
  tick(s, 0.4)
  assert.equal(s.staff.target, '接杯架')
  act(s, '接杯架', 0)
  tick(s, 6)
  assert.equal(s.hands[0].label.drink, 'pearlVelvet')
  assert.equal(s.staff.served, 0)
  assert.equal(s.staff.standCups, undefined)
})
for (const reason of ['少珠', '取消', '到期', '无签'])
  test('架上异常留给店主 · ' + reason, () => {
    const s = assigned()
    if (reason === '少珠') delete s.blender.cup.pearls
    if (reason === '无签') delete s.blender.cup.label
    tick(s, 4)
    if (reason === '取消') expire(s, 1)
    if (reason === '到期') s.blender.cup.until = s.time
    tick(s, 5)
    assert.equal(standOrder(s), undefined)
    assert.ok(s.blender.cup)
    assert.match(staffAlert(s), /检查|没签|对不上/)
  })
test('四杯冰沙要留三秒核单，提前一秒开打的首杯不能让阿满装袋', () => {
  const early = slushShift(10)
  assert.equal(early.pickups.length, 0)
  assert.equal(early.s.ledger.errors, 0)
  for (const start of [11, 15, 20, 30]) {
    const { s, pickups } = slushShift(start)
    assert.equal(pickups.length, 4)
    assert.equal(s.staff.packed, 4)
    assert.equal(s.staff.standCups, 4)
    assert.ok(s.staff.walked > 15)
    assert.equal(s.ledger.autoRinses, 4)
    assert.equal(s.ledger.flows.售茶, 4800)
    assert.equal(s.ledger.errors, 0)
  }
})

test('闭店分记架取与装袋，不重复算作当面交杯', () => {
  const { s } = slushShift()
  resetStations(s)
  act(s, '打烊', 0)
  const day = s.history[0]
  assert.equal(day.standCups, 4)
  assert.equal(day.staffPacked, 4)
  assert.equal(day.staffCups, 0)
  act(s, '次日', 0)
  assert.equal(s.history[0].standCups, 4)
  assert.equal(s.staff?.standCups ?? 0, 0)
})

test('前后台同单剩九秒，单手先救早化的，双手沿途捎上两杯', () => {
  const single = crossShift()
  assert.equal(single.trace[0].id, '接杯12')
  tick(single.s, 5)
  assert.equal(single.s.ledger.errors, 1)
  for (const pad of [8, 9, 10, 11, 12]) {
    const { s, walked, trace } = crossShift(9, null, pad, true)
    assert.equal(trace[0].id, '接杯接杯架')
    assert.equal(trace[1].id, '再接一杯' + pad)
    assert.equal(s.staff.standCups, 1)
    tick(s, 5)
    if (pad === 8) {
      assert.equal(s.staff.packed, 1)
      assert.equal(s.served, 0)
      assert.ok(trace.some((e) => e.id.startsWith('退回废杯')))
    } else {
      assert.ok(walked < single.walked)
      assert.equal(s.served, 2)
      assert.equal(s.ledger.flows.售茶, 2400)
      assert.equal(s.ledger.errors, 0)
    }
  }
})
test('玩家占后场改接右排，玩家占右排先封手里那杯', () => {
  const rear = crossShift(9, { x: 3.04, z: 2.24 }, 12, true)
  assert.equal(rear.trace[0].id, '接杯12')
  assert.equal(rear.s.blender.cup.label.n, 2)
  const front = crossShift(9, { x: 0.76, z: 1.12 }, 8, true)
  assert.equal(front.trace[1].id, '封杯封杯')
  assert.equal(front.s.slots[8].label.n, 1)
  for (const { s, trace } of [rear, front]) {
    assert.equal(s.staff.packed, 1)
    assert.ok(trace.some((e) => e.id.startsWith('借过一下')))
  }
})

test('学过普通珍珠的份量，绵瓜出缸后从架上接杯补珠，缺料留架等锅', () => {
  let s = crewOrder(1)
  act(s, '接杯区域', 1)
  s.kitchen.pot.left = 0
  tick(s, 6)
  assert.ok(s.blender.cup.blended)
  assert.match(staffAlert(s), /珍珠不够/)
  s.kitchen.pot.left = 6
  assert.ok(standOrder(s))
  for (let i = 0; i < 80 && s.blender.cup; i++) tick(s, 0.1)
  assert.ok(s.staff.hands[1]?.blended)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 25)
  assert.equal(s.staff.served, 1, s.msg)
  assert.equal(s.ledger.staffPearls, 1)
  assert.equal(s.kitchen.pot.left, 5)
})
