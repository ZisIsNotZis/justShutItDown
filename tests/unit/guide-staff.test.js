import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { career } from '../../tools/sim/simulate-career.mjs'
import { guide, focusTicket } from '../../src/guide.js'
import { yieldStep } from '../../src/aisle.js'
import { rush } from '../../tools/sim/simulate-guided-rush.mjs'

function firstCup() {
  const { s } = career({ shifts: 5 })
  for (const id of ['请店员', '接单开关', '接单开关']) act(s, id, 0)
  tick(s, 1)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], {
    fruit: true,
    tea: 300,
    hits: 4,
    until: s.time + 120,
  })
  return s
}
test('交接听分区，未配好先自己做，员工暂停后可接回原签', () => {
  const s = firstCup()
  assert.equal(guide(s)[0], 8)
  act(s, '接杯区域', 1)
  assert.equal(guide(s)[0], 7)
  s.hands[0].tea = 150
  assert.notEqual(guide(s)[0], 7)
  s.hands[0].tea = 300
  act(s, 7, 0)
  assert.equal(focusTicket(s).n, 2)
  act(s, '请店员', 0)
  assert.equal(focusTicket(s).n, 1)
})
test('右手看签提桶只算同单未取的正常冰签，左键切回三杯再点关闭', () => {
  for (const extra of [10, 11]) {
    let s = firstCup()
    act(s, 8, 0)
    act(s, '店员补冰', 1)
    s.printer.roll.forEach((l, i) => (l.ice = i < extra))
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 18)
    assert.equal(s.staff.refills ?? 0, extra === 11 ? 1 : 0)
    assert.equal(s.staff.served, 1)
    act(s, '店员补冰', 0)
    assert.equal(s.staff.refill, true)
    assert.equal(s.staff.forecastIce, false)
    act(s, '店员补冰', 0)
    assert.equal(s.staff.refill, false)
  }
})
test('工位被占，员工沿台边让开，身后有人时不穿人', () => {
  const w = { x: 1.255, z: 1.12 }
  const p = { x: 1.00261, z: 1.54 }
  assert.deepEqual(yieldStep(w, p), { x: w.x, z: 0.88 })
  assert.equal(yieldStep(w, [p, { x: 1.255, z: 0.93 }]), undefined)
  assert.equal(yieldStep(w, { x: 3, z: 1.54 }), undefined)
})
for (const zone of [0, 1, 2, 3])
  test('百杯跟单分区 ' + zone + ' 中途读档，阿满接完尾单', () => {
    const r = rush(100, 'auto', 0.3, true, zone)
    assert.equal(r.served, 100)
    assert.equal(r.staff, 100)
    assert.ok(r.saved && r.refills > 0 && r.t < r.due)
    assert.deepEqual([r.spilled, r.errors, r.missed], [0, 0, 0])
  })
test('阀右垫自愿兼接，原排照用，空位优先，暂停、撤派和读档保留实体杯', () => {
  for (let zone = 0; zone < 4; zone++) {
    let s = firstCup()
    for (let i = 0; i < zone; i++) act(s, '接杯区域', 1)
    const original = guide(s)[0]
    assert.match(act(s, '阀旁接杯', 0), /空手/)
    act(s, '阀旁接杯', 1)
    assert.equal(guide(s)[0], 2)
    act(s, '取杯', 1)
    act(s, 2, 1)
    assert.equal(guide(s)[0], original)
    act(s, 2, 1)
    act(s, 2, 0)
    act(s, '请店员', 0)
    s = restore(JSON.parse(JSON.stringify(s)))
    tick(s, 8)
    assert.equal(s.slots[2].label.n, 1)
    act(s, '阀旁接杯', 0)
    act(s, '请店员', 0)
    tick(s, 6)
    assert.equal(s.slots[2].label.n, 1)
    act(s, '阀旁接杯', 0)
    tick(s, 12)
    assert.equal(s.staff.nearPickups, 1)
    assert.equal(s.staff.served, 1)
    assert.equal(s.staff.assignment ?? 0, zone)
  }
})
test('阀右不是阀下，半杯和污染杯留给玩家处理', () => {
  const s = firstCup()
  act(s, '阀旁接杯', 1)
  act(s, 1, 0)
  tick(s, 5)
  assert.ok(s.slots[1])
  act(s, 1, 0)
  s.hands[0].tea = 110
  act(s, 2, 0)
  tick(s, 4)
  assert.equal(s.slots[2].tea, 110)
  Object.assign(s.slots[2], { tea: 300, tainted: true })
  tick(s, 4)
  assert.ok(s.slots[2].tainted)
  assert.equal(s.staff.nearPickups, undefined)
})

test('阿满已接一杯，后场只有七份也能顺路提回，不单跑一杯', () => {
  const s = firstCup()
  s.ice.reserve = 7
  s.ice.remaining = 30
  act(s, 8, 0)
  act(s, '店员补冰', 1)
  tick(s, 18)
  assert.equal(s.staff.iceMoved, 7)
  assert.equal(s.staff.served, 1)
  assert.equal(s.ice.bin, 6)
  assert.equal(s.ice.reserve, 0)
})
