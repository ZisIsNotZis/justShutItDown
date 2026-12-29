import { bookedShop } from '../../tools/sim/simulate-slush.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { strokeTime, rinseTime, blendSeconds } from '../../src/blender.js'
import { prepared } from '../../tools/velvet-fixture.mjs'
import { week } from '../../tools/sim/simulate-velvet.mjs'
import { tasks } from '../../src/hygiene.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function mixed(drink) {
  const s = prepared(drink)
  if (drink === 'slush') for (let i = 0; i < 3; i++) act(s, '加冰', 0)
  act(s, '加装洗缸', 1)
  assert.ok(s.blender.sprayer)
  const duration = blendSeconds(s.hands[0])
  act(s, '搅拌机', 0)
  tick(s, duration + strokeTime)
  assert.ok(s.blender.mix.blended)
  return s
}
test('两种产品接回后才自洗，跨帧和跨档按出料结束时间计，封口不占缸', () => {
  for (const drink of ['slush', 'velvet']) {
    let s = mixed(drink)
    tick(s, 2)
    assert.ok(s.blender.mix)
    act(s, '搅拌机', 0)
    const start = s.time
    tick(s, strokeTime - 0.01)
    assert.ok(!s.blender.autoCycle)
    s = reload(s)
    tick(s, 0.61)
    assert.ok(s.hands[0].blended)
    assert.ok(Math.abs(s.blender.until - start - strokeTime - rinseTime) < 1e-7)
    assert.ok(tasks(s).includes('冲洗搅拌机'))
    assert.match(act(s, '冲洗搅拌机', 1), /自动冲洗/)
    act(s, '封杯', 0)
    act(s, '出餐', 0)
    assert.equal(s.served, 1)
    s = reload(s)
    tick(s, 1.41)
    assert.ok(!s.blender.dirty)
    assert.equal(s.ledger.autoRinses, 1)
    assert.equal(s.ledger.manualRinses, undefined)
  }
})
test('长步跨出缸与洗净只记一次，未取成品留缸，过期仍需主动弃料', () => {
  const s = mixed('velvet')
  act(s, '搅拌机', 0)
  tick(s, strokeTime + rinseTime + 4)
  assert.ok(!s.blender.dirty)
  assert.equal(s.ledger.autoRinses, 1)
  const t = mixed('slush')
  tick(t, 140)
  assert.ok(t.blender.mix)
  assert.match(act(t, '冲洗搅拌机', 1), /弃余料/)
  tick(t, 2)
  assert.equal(t.ledger.dumpedBlends, 1)
  assert.equal(t.ledger.manualRinses, 1)
  assert.equal(t.ledger.autoRinses, undefined)
})
test('双席只能买一次喷头，手忙、资金不足、占缸时不能安装', () => {
  const s = room(prepared())
  const buy = (seat) => command(s, seat, { id: '加装洗缸', h: 0 })
  assert.match(buy(0), /空手/)
  const balance = s.money
  s.money = 31
  assert.match(buy(1), /32/)
  s.money = balance
  act(s, '搅拌机', 0)
  assert.match(buy(1), /清空/)
  tick(s, 4)
  act(s, '冲洗搅拌机', 1)
  tick(s, 2)
  buy(1)
  buy(1)
  assert.equal(s.ledger.flows.设备, -10800)
})
test('连续七班对照，手动及时开洗和自洗占缸相同，喷头省动作且账上只扣一次', () => {
  const manual = week('velvet')
  const auto = week('velvet', 360, false, undefined, { sprayer: true })
  assert.deepEqual(
    auto.history.map((d) => [d.cups, d.net, d.autoRinses]),
    manual.history.map((d) => [d.cups, d.net, d.manualRinses]),
  )
  assert.equal(
    auto.history.reduce((n, d) => n + d.autoRinses, 0),
    20,
  )
  assert.equal(manual.money - auto.money, 32)
})

test('四杯冰沙轮手，左手接回时右手已有下一杯，冲洗期间封杯入袋', () => {
  const s = bookedShop()
  act(s, '加装洗缸', 0)
  const order = s.book.queue[0]
  tick(s, 24)
  function load(i) {
    const h = i % 2
    for (const id of ['取杯', '标签机', '加瓜', 1, '茶阀']) act(s, id, h)
    tick(s, 1.875)
    if (s.open) act(s, '茶阀', h)
    for (const id of [1, '糖泵', '加冰', '加冰', '加冰']) act(s, id, h)
    assert.equal(s.hands[h].label.n, i + 1)
  }
  load(0)
  for (let i = 0; i < 4; i++) {
    const h = i % 2
    act(s, '搅拌机', h)
    tick(s, strokeTime)
    if (i < 3) load(i + 1)
    tick(s, Math.max(0, s.blender.until - s.time) + 0.01)
    act(s, '搅拌机', h)
    tick(s, strokeTime)
    assert.ok(s.blender.autoCycle)
    if (i < 3) {
      assert.ok(s.hands.every(Boolean))
      assert.match(act(s, '搅拌机', 1 - h), /自动冲洗/)
    }
    act(s, '封杯', h)
    act(s, '甲位', h)
    assert.equal(s.hands[h], null)
    tick(s, rinseTime)
  }
  tick(s, Math.max(0, order.pickupAt - s.time) + 4)
  assert.equal(s.served, 4)
  assert.equal(s.ledger.autoRinses, 4)
})

test('冲洗不清接触记录，搭档启动消毒，不能重复开机或倒料，排水后才放行', () => {
  for (const drink of ['slush', 'velvet']) {
    let s = room(mixed(drink))
    act(s, '搅拌机', 0)
    tick(s, 3)
    assert.equal(s.blender.dirty, false)
    assert.equal(s.blender.contact, drink === 'slush' ? '果' : '奶')
    assert.ok(tasks(s).includes('搅拌缸清洗消毒'))
    command(s, 1, { id: '冲洗搅拌机', h: 0 })
    const until = s.blender.until
    assert.equal(until - s.time, drink === 'slush' ? 6 : 8)
    assert.match(act(s, '冲洗搅拌机', 1), /循环清洗/)
    assert.equal(s.blender.until, until)
    tick(s, until - s.time - 3)
    s = reload(s)
    const c = structuredClone(s.hands[0])
    assert.match(act(s, '搅拌机', 0), /缸内消毒/)
    assert.deepEqual(s.hands[0], c)
    act(s, '封杯', 0)
    act(s, '出餐', 0)
    assert.equal(s.served, 1)
    tick(s, 2.1)
    assert.match(act(s, '冲洗搅拌机', 1), /排水/)
    assert.ok(tasks(s).includes('等洗缸消毒排水结束'))
    tick(s, 12)
    s = reload(s)
    assert.equal(s.blender.contact, undefined)
    assert.equal(s.ledger.jarCycles, 1)
    assert.equal(s.ledger.dairyCycles ?? 0, drink === 'velvet' ? 1 : 0)
    assert.equal(s.ledger.autoRinses, 1)
    assert.equal(s.ledger.manualRinses, undefined)
    assert.match(act(s, '冲洗搅拌机', 1), /已干净/)
  }
})
test('含奶后再打冰沙、弃料，程序按含奶处理，洗好再做才重算', () => {
  const s = mixed('velvet')
  act(s, '冲洗搅拌机', 1)
  tick(s, 2)
  function slush() {
    const t = prepared('slush')
    for (let i = 0; i < 3; i++) act(t, '加冰', 0)
    s.hands[0] = { ...t.hands[0], until: s.time + 120 }
    act(s, '搅拌机', 0)
    tick(s, 6)
    assert.ok(s.blender.mix.blended)
    act(s, '冲洗搅拌机', 1)
    tick(s, 2)
  }
  slush()
  assert.equal(s.blender.contact, '奶')
  act(s, '冲洗搅拌机', 1)
  tick(s, 8)
  slush()
  assert.equal(s.blender.contact, '果')
  assert.equal(s.ledger.dumpedBlends, 3)
  assert.equal(s.ledger.jarCycles, 1)
})

test('小禾等杯间冲洗完按消毒，趁排水擦台，玩家提前按下不重记', () => {
  for (const takeOver of [false, true]) {
    const s = prepared()
    act(s, '搅拌机', 0)
    tick(s, 4)
    act(s, '搅拌机', 0)
    tick(s, 1)
    for (const id of ['封杯', '出餐', '请备料员', '店员清皮']) act(s, id, 0)
    for (let i = 0; i < 150 && s.prepper.task !== '启动消毒'; i++) tick(s, 0.1)
    assert.equal(s.prepper.task, '启动消毒')
    assert.equal(s.ledger.manualRinses, 1)
    if (takeOver) act(s, '冲洗搅拌机', 1)
    tick(s, 3)
    assert.ok(s.blender.sanitizing)
    assert.equal(s.prepper.hands[0]?.tool, '抹布')
    tick(s, 22)
    assert.equal(s.ledger.jarCycles, 1)
    assert.equal(s.ledger.dumpedBlends, undefined)
  }
})
test('小禾到洗缸牌前玩家倒入下一缸，不自动倒掉任何成品', () => {
  const s = prepared()
  act(s, '搅拌机', 0)
  tick(s, 4)
  act(s, '搅拌机', 0)
  tick(s, 1)
  for (const id of ['封杯', '出餐', '请备料员', '店员清皮', '搅拌机'])
    act(s, id, 0)
  tick(s, 3)
  assert.equal(s.prepper.task, '启动消毒')
  s.hands[0] = { ...prepared().hands[0], until: s.time + 120 }
  act(s, '搅拌机', 0)
  tick(s, 20)
  assert.ok(s.blender.mix.blended)
  assert.equal(s.ledger.jarCycles, undefined)
  assert.equal(s.ledger.dumpedBlends, undefined)
})
