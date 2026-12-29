import test from 'node:test'
import assert from 'node:assert/strict'
import { command, room } from '../../src/coop.js'
import { placeKey, trackPlaces } from '../../src/occupancy.js'
import { act } from '../../src/shop.js'

function shift() {
  const s = room(),
    controls = trackPlaces()
  s.money = 120
  const press = (id, h = 0) => {
    const data = { id, h, revision: controls.snapshot(s)[placeKey(id, h)] }
    return (seat = 0) =>
      controls.apply(s, data, seat, () => command(s, seat, data))
  }
  return { s, press }
}

test('两人同时雇人只付一班工资，迟来的暂停不能跨过复工', () => {
  for (const [role, id, x] of [
    ['staff', '请店员', 1.4],
    ['prepper', '请备料员', -3.7],
  ]) {
    const { s, press } = shift()
    s.positions[0].x = x - 0.25
    s.positions[1].x = x + 0.25
    const hire = press(id)
    hire()
    assert.match(hire(1), /在岗/)
    const stop = press(id)
    stop(1)
    assert.equal(s[role].active, false)
    press(id)()
    assert.match(stop(), /状态已变/)
    assert.equal(s[role].active, true)
    assert.equal(s.ledger.flows.工资, -2400)
  }
})

test('排班牌左右键分开核对，快捷键和同一清运指令共用状态', () => {
  const { s, press } = shift()
  act(s, '请备料员', 0)
  for (const p of s.positions) p.x = -2.91
  const clean = press('店员清皮'),
    recycle = press('店员清皮', 1),
    hotkey = press('喊常清')
  clean()
  recycle(1)
  assert.ok(s.prepper.autoClean && s.prepper.recycle)
  assert.match(hotkey(1), /状态已变/)
  assert.match(recycle(), /状态已变/)
  press('喊常清')()
  assert.equal(s.prepper.autoClean, false)
  assert.match(clean(1), /状态已变/)
})

test('补瓜换人后旧指令不转派，走路与手上物品不打断新派工', () => {
  const { s, press } = shift()
  act(s, '请店员', 0)
  const old = press('店员补瓜')
  act(s, '请备料员', 0)
  assert.match(old(), /小禾/)
  const fresh = press('店员补瓜')
  s.prepper.x += 0.1
  s.prepper.hands[0] = { tool: '整瓜' }
  s.positions[1].x = -2.4
  fresh(1)
  assert.equal(s.prepper.fruitRunner, true)
  assert.equal(s.staff.fruitRunner, false)
})

test('新补的冰不能被旧清洗指令倒掉，制冰进度本身不改变意图', () => {
  const { s, press } = shift()
  s.ice.bin = 0
  s.ice.used = true
  s.maker = { on: true, progress: 0.4 }
  const discard = press('撤冰清洗')
  s.ice.bin = 12
  assert.match(discard(), /状态已变/)
  assert.equal(s.ice.bin, 12)
  assert.ok(s.maker.on)
  const current = press('撤冰清洗')
  s.maker.progress = 0.6
  assert.match(current(), /弃冰 12 份/)
  assert.equal(s.ledger.wasteIce, 12)
  assert.match(current(1), /冲洗中/)
})

test('管茶和代订可以分头派，收奶被撤时不能用旧指令恢复订奶', () => {
  const { s, press } = shift()
  act(s, '请备料员', 0)
  const tea = press('店员管茶'),
    order = press('店员管茶', 1)
  tea()
  order(1)
  assert.ok(s.prepper.teaSupply && s.prepper.teaDuty)
  assert.match(order(), /状态已变/)
  press('店员订奶')()
  const buy = press('店员订奶')
  press('店员收奶')(1)
  assert.match(buy(), /状态已变/)
  assert.equal(s.prepper.milkOrders, false)
  assert.equal(s.prepper.milkDuty, false)
})

test('跨日旧雇用和回到原区前的排班操作失效', () => {
  const { s, press } = shift()
  const old = press('请店员')
  s.day++
  assert.match(old(), /状态已变/)
  assert.equal(s.money, 120)
  press('请店员')()
  const assign = press('接杯区域')
  for (let i = 0; i < 4; i++) press('接杯区域')()
  assert.equal(s.staff.assignment, 0)
  assert.match(assign(1), /状态已变/)
  assert.equal(s.staff.assignment, 0)
})

test('等客擦台要走到清皮牌，撤派与收摊清洁各自核对', () => {
  const { s, press } = shift()
  act(s, '请备料员', 0)
  const idle = press('等客擦台')
  assert.match(idle(), /太远/)
  for (const p of s.positions) p.x = -2.91
  press('店员清皮')()
  assert.match(idle(1), /等客|手头没单/)
  assert.match(idle(), /状态已变/)
  assert.ok(s.prepper.autoClean && s.prepper.idleWipe)
})

test('空台接杯只认眼前的布局。迟到的撤派不能覆盖搭档刚换的工位', async () => {
  const { moveStation } = await import('../../src/layout.js')
  const { s, press } = shift()
  s.positions[0].x = 1.34
  act(s, '请店员', 0)
  assert.match(press('空台接杯', 1)(), /后台/)
  const late = press('空台接杯', 1)
  moveStation(s, '加瓜')
  assert.match(press('空台接杯', 1)(), /放稳/)
  assert.match(moveStation(s, '后台'), /兼接左一/)
  assert.match(late(), /状态已变/)
  assert.equal(s.staff.benchDuty, true)
  assert.match(press('空台接杯', 1)(), /暂放/)
})

test('两席交叉派收瓜和代订瓜，迟到的收货开关不能撤掉新授权', () => {
  const { s, press } = shift()
  s.positions[0].x = -3.9
  s.positions[1].x = -3.35
  act(s, '请备料员', 0)
  act(s, '店员备瓜', 1)
  const stop = press('店员备瓜', 1)
  const order = press('店员订瓜')
  order()
  assert.ok(s.prepper.melonOrders)
  assert.match(stop(1), /代订瓜/)
  assert.match(order(1), /代订瓜/)
  assert.ok(s.prepper.melonOrders && s.prepper.receive)
})
