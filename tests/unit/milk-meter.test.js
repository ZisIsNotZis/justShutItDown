import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { room, command } from '../../src/coop.js'
import { tasks } from '../../src/hygiene.js'
import { closingGuide } from '../../src/closing-guide.js'
const tool = '定量奶壶'
function setup() {
  const s = fresh()
  act(s, '鲜奶', 0)
  act(s, tool, 0)
  for (let i = 0; i < 4; i++) act(s, '鲜奶', 0)
  return s
}
test('装三份，扫杯不重复，重载继承期限，送洗后才能打烊', () => {
  let s = setup()
  assert.equal(s.money, 8)
  assert.equal(s.kitchen.milk, 390)
  for (let i = 8; i <= 10; i++)
    s.slots[i] = { ...cup(), tea: 220, until: i === 9 ? 50 : 180 }
  act(s, 8, 0)
  act(s, 8, 0)
  assert.equal(s.hands[0].count, 2)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, 9, 0)
  act(s, 10, 0)
  assert.deepEqual(
    s.slots.slice(8, 11).map((c) => [c.milk, c.until]),
    [
      [130, 90],
      [130, 50],
      [130, 90],
    ],
  )
  assert.equal(s.hands[0].count, 0)
  act(s, '鲜奶', 0)
  assert.equal(s.kitchen.milk, 390)
  assert.equal(closingGuide(s)[0], '清洗站')
  act(s, '清洗站', 0)
  assert.ok(tasks(s).includes('等奶壶洗净'))
  act(s, tool, 0)
  assert.equal(s.hands[0], null)
  tick(s, 2)
  act(s, tool, 0)
  assert.equal(s.hands[0].count, 0)
  assert.equal(s.money, 8)
})
test('过量、脏杯、封杯和到期奶不出料，弃奶记入日结', () => {
  const s = setup()
  for (const patch of [
    { tea: 371 },
    { tainted: true },
    { lid: true },
    { until: 0 },
  ]) {
    s.slots[8] = { ...cup(), ...patch }
    act(s, 8, 0)
    assert.equal(s.hands[0].count, 3)
  }
  s.slots[8] = cup()
  tick(s, 90)
  act(s, 8, 0)
  assert.equal(s.slots[8].milk, undefined)
  act(s, '清洗站', 0)
  assert.equal(s.ledger.wasteMilk, 390)
  s.slots[8] = null
  tick(s, 2)
  act(s, '打烊', 0)
  assert.equal(s.history[0].wasteMilk, 780)
  act(s, '次日', 0)
  act(s, tool, 0)
  assert.ok(s.hands[0])
})
test('双席共用一壶，开盒期限不因转装延长', () => {
  const s = room()
  const use = (seat, id) => command(s, seat, { id, h: 0 })
  use(0, '鲜奶')
  tick(s, 415)
  use(1, tool)
  use(0, tool)
  assert.equal(s.hands[0], null)
  use(1, '鲜奶')
  assert.equal(s.partner.hands[0].until, 420)
  s.slots[8] = cup()
  use(1, 8)
  assert.equal(s.slots[8].until, 420)
  assert.equal(s.kitchen.milk, 650)
})
test('清洗站不重叠占用，未送洗不报废，重复点击不再扣奶', () => {
  const s = setup()
  s.clean.cycle = 1
  act(s, '清洗站', 0)
  assert.equal(s.hands[0].count, 3)
  tick(s, 1)
  act(s, '清洗站', 0)
  act(s, '清洗站', 0)
  assert.equal(s.ledger.wasteMilk, 390)
  act(s, '捣棒', 1)
  assert.match(act(s, '清洗站', 1), /奶壶清洗中/)
  tick(s, 2)
  act(s, '清洗站', 1)
  assert.ok(s.clean.cycle)
})
