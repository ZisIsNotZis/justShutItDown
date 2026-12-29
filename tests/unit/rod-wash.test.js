import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { closingGuide } from '../../src/closing-guide.js'
import { soilRod, tasks } from '../../src/hygiene.js'
import { dockPrice } from '../../src/rod-wash.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
test('双席重复购买只入账一次，持棒人动手才洗，远处不能遥控', () => {
  const s = room()
  soilRod(s)
  const click = (seat, id) => command(s, seat, { id, h: 0 })
  s.positions[1].x = 3
  click(1, '装洗棒座')
  assert.ok(!s.rodWasher)
  s.positions[1].x = 0.65
  click(0, '装洗棒座')
  click(1, '装洗棒座')
  assert.equal(s.money, 30 - dockPrice)
  assert.equal(s.ledger.flows.设备, -dockPrice * 100)
  assert.equal(s.clean.cycle, 0)
  click(1, '捣棒')
  click(0, '原位洗棒')
  assert.equal(s.clean.cycle, 0)
  assert.equal(s.partner.hands[0].tool, '捣棒')
  s.positions[1].x = 3
  click(1, '原位洗棒')
  assert.equal(s.clean.cycle, 0)
  s.positions[1].x = 0.65
  click(1, '原位洗棒')
  assert.equal(s.partner.hands[0], null)
  assert.ok(s.clean.localRod)
  tick(s, 0.8)
  for (const i of [0, 1]) {
    for (const id of ['原位洗棒', '捣棒', '暴锤', '捶皮'])
      assert.match(click(i, id), /清洗/)
  }
  assert.ok(s.clean.cycle < 1.61)
  assert.ok(tasks(s).includes('等洗棒结束'))
  const r = reload(s)
  tick(r, 1.6)
  assert.equal(r.clean.rod, false)
  assert.equal(r.clean.rodUntil, null)
  assert.ok(!r.clean.localRod)
  assert.equal(r.clean.bench, 1)
  act(r, '捣棒', 0)
  assert.equal(r.hands[0].tool, '捣棒')
})
test('购置与开机不吞物品，不绕洗手，不赊设备，次日继续用', () => {
  const s = fresh()
  soilRod(s)
  act(s, '原位洗棒', 0)
  assert.equal(s.clean.cycle, 0)
  act(s, '装洗棒座', 0)
  act(s, '取杯', 0)
  assert.ok(s.hands[0])
  act(s, '原位洗棒', 0)
  assert.ok(s.hands[0])
  s.clean.hands[1] = true
  act(s, '原位洗棒', 1)
  assert.equal(s.clean.cycle, 0)
  act(s, '清洗站', 1)
  assert.equal(closingGuide(s)[0], '原位洗棒')
  act(s, '原位洗棒', 1)
  tick(s, 2.4)
  act(s, '原位洗棒', 1)
  assert.equal(s.clean.cycle, 0)
  s.hands[0] = null
  s.phase = 'closed'
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.equal(s.rodWasher, true)
  const poor = fresh()
  act(poor, '大口阀', 0)
  act(poor, '装洗棒座', 0)
  assert.equal(poor.money, 2)
  assert.ok(!poor.rodWasher)
})
for (const tool of ['分茶壶', '定量奶壶'])
  for (const local of [false, true])
    test((local ? '原位洗棒可以同时洗' : '主槽洗棒不能同时洗') + tool, () => {
      const s = fresh()
      soilRod(s)
      if (local) {
        act(s, '装洗棒座', 0)
        act(s, '原位洗棒', 0)
      } else {
        act(s, '捣棒', 0)
        act(s, '清洗站', 0)
      }
      assert.equal(s.clean.cycle, 2.4)
      if (tool === '分茶壶') s.jug = { dock: null }
      else s.meter = { ready: 0 }
      s.hands[1] = { tool, tea: 60, count: 1, until: 20 }
      act(s, '清洗站', 1)
      assert.equal(!s.hands[1], local)
      if (local) {
        assert.ok(s.jug?.wash || s.meter?.ready)
        const r = reload(s)
        tick(r, 2.5)
        assert.ok(!r.clean.rod)
        if (tool === '分茶壶') assert.ok(r.jug.sink)
        else assert.ok(r.meter.ready <= r.time)
      }
    })
test('奶壶占主槽，分茶壶和棒都送不进去，侧槽和台边照用', () => {
  const s = fresh()
  soilRod(s)
  act(s, '装洗棒座', 0)
  s.meter = { ready: 2 }
  act(s, '捣棒', 0)
  s.jug = { dock: null }
  s.hands[1] = { tool: '分茶壶', tea: 20, until: 20 }
  for (const h of [0, 1]) assert.match(act(s, '清洗站', h), /奶壶清洗中/)
  assert.equal(s.hands[1].tea, 20)
  assert.equal(s.hands[0].tool, '捣棒')
  act(s, '原位洗棒', 0)
  s.hands[0] = { tool: '瓜勺' }
  act(s, '清洗站', 0)
  assert.ok(s.clean.scoopWash && s.clean.localRod)
  tick(s, 2)
  assert.equal(s.clean.scoopWash, undefined)
  assert.ok(s.clean.cycle > 0)
  act(s, '清洗站', 1)
  assert.equal(s.jug.wash, 2.4)
  assert.equal(s.ledger.wasteTea, 20)
})
test('老瓜先后接触同一根棒，换杯与读档不延长残留期限，洗后重新计时', () => {
  const s = fresh()
  s.melon = 3
  s.fruitDates = [6, 70, 120]
  for (const h of [0, 1]) {
    act(s, '取杯', h)
    act(s, '加瓜', h)
  }
  for (const h of [1, 0, 1]) {
    act(s, '暴锤', h)
    assert.equal(s.clean.rodUntil, s.hands[0].hits ? 6 : 70)
  }
  act(s, 3, 0)
  const t = reload(s)
  tick(t, 6)
  assert.match(act(t, '暴锤', 1), /残留到期/)
  assert.equal(t.hands[1].hits, 2)
  assert.equal(t.hands[1].until, 70)
  act(t, '装洗棒座', 0)
  act(t, '原位洗棒', 0)
  tick(t, 2.4)
  act(t, '暴锤', 1)
  assert.equal(t.hands[1].hits, 3)
  assert.equal(t.clean.rodUntil, 70)
})

test('临期自洗只算停锤后的空档，跨步长、读档、排水结束一致', () => {
  const s = fresh()
  act(s, '装洗棒座', 0)
  act(s, '开启自洗棒', 0)
  soilRod(s, { until: 25 })
  tick(s, 9.8)
  assert.equal(s.clean.cycle, 0)
  soilRod(s, { until: 80 })
  tick(s, 2.99)
  assert.equal(s.clean.cycle, 0)
  const long = reload(s)
  tick(long, 5)
  tick(s, 0.71)
  assert.ok(Math.abs(s.clean.cycle - 1.7) < 1e-6)
  const r = reload(s)
  tick(r, 1.4)
  assert.equal(r.clean.rod, true)
  assert.match(act(r, '捣棒', 0), /清洗/)
  tick(r, 0.3)
  assert.equal(r.clean.rod, false)
  assert.deepEqual(long.clean, r.clean)
  act(r, '关闭自洗棒', 0)
  soilRod(r, { until: 17 })
  tick(r, 6)
  assert.equal(r.clean.rod, true)
})
test('自洗不抢搭档手中棒、不占洗壶主槽，模式开关受距离与脏手限制', () => {
  const s = room()
  const click = (id) => command(s, 1, { id, h: 0 })
  act(s, '装洗棒座', 0)
  s.positions[1].x = 3
  click('开启自洗棒')
  assert.ok(!s.autoRod)
  s.positions[1].x = 0.65
  s.partner.dirty[0] = true
  click('开启自洗棒')
  assert.ok(!s.autoRod)
  s.partner.dirty[0] = false
  click('开启自洗棒')
  click('开启自洗棒')
  assert.equal(s.autoRod, true)
  click('捣棒')
  soilRod(s, { until: 5 })
  tick(s, 7)
  assert.equal(s.clean.cycle, 0)
  assert.equal(s.partner.hands[0].tool, '捣棒')
  click('捣棒')
  s.meter = { ready: s.time + 5 }
  tick(s, 0.1)
  assert.ok(s.clean.localRod)
  assert.ok(Math.abs(s.clean.cycle - 2.3) < 1e-6)
  assert.match(act(s, '原位洗棒', 0), /清洗/)
  tick(s, 2.3)
  assert.equal(s.clean.rod, false)
  assert.ok(s.meter.ready > s.time)
})
