import { command, room } from '../../src/coop.js'
import { moduleLocation } from '../../src/layout.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { closingGuide } from '../../src/closing-guide.js'
import { cup } from '../../src/prep.js'
import { singlePressStep, singlePressOrder } from '../../src/stage-guide.js'

function setup(drink = 'melonLemon') {
  const s = fresh()
  s.money = 300
  s.melon = 4
  s.fruitDates = [300, 300, 300, 300]
  s.tea = 3000
  s.teaDate = 500
  s.book.locals = drink === 'melon' ? 0 : 2
  for (const id of [
    '五杯锤',
    '偏心锤头',
    '计件器',
    ...(drink === 'melon' ? [] : ['下架melon', '上架' + drink]),
    '接单开关',
  ])
    act(s, id, 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].drink, drink)
  return s
}
const next = (s, on = true) =>
  guide(s, undefined, null, false, true, false, true, false, false, false, on)
function prepare(s, h = 0) {
  for (const id of ['取杯', '标签机', '柠檬片', '加冰']) act(s, id, h)
}
for (const drink of ['melon', 'lemon', 'melonLemon']) {
  test(drink + ' 散单从取杯到茶阀，左排开机后读档，关店尾单不重捣', () => {
    let s = setup(drink)
    const steps = []
    for (let i = 0; i < 20; i++) {
      const [id, text] = next(s)
      if (id === 1) break
      if (id == null) {
        assert.match(text, /等锤头/)
        tick(s, 0.35)
        continue
      }
      steps.push(id)
      act(s, id, 0)
      tick(s, 0.1)
      if (id === '五杯锤') {
        s = restore(JSON.parse(JSON.stringify(s)))
        assert.match(
          closingGuide(s, null, true, false, false, true)[1],
          /等锤头/,
        )
      }
    }
    assert.deepEqual(steps.slice(-3), [3, '五杯锤', 3])
    assert.equal(next(s)[0], 1)
    assert.equal(s.ledger.machineHits, drink === 'melonLemon' ? 8 : 4)
    assert.ok(!s.ledger.handHits)
    assert.equal(s.ledger.machineLog.rows.五杯锤.touched, 1)
    assert.equal(s.ledger.machineLog.rows.五杯锤.sold, 0)
  })
}
test('右手已捣两下再接力，残留临期先洗，另一杯占位时不会开整排', () => {
  const s = setup()
  prepare(s, 1)
  assert.equal(next(s, false)[0], '暴锤')
  act(s, '暴锤', 1)
  act(s, '暴锤', 1)
  assert.equal(next(s)[0], '加瓜')
  act(s, '加瓜', 1)
  assert.match(next(s)[1], /右键放左排/)
  act(s, 3, 1)
  s.slots[7] = cup()
  assert.notEqual(next(s)[0], '五杯锤')
  s.slots[7] = null
  s.press.dirtyUntil = s.time + 2
  assert.equal(next(s)[0], '洗锤头')
  act(s, '洗锤头', 0)
  assert.match(next(s)[1], /等锤头洗净/)
  tick(s, 3.1)
  assert.equal(next(s)[0], '五杯锤')
  act(s, '五杯锤', 0)
  tick(s, 6)
  assert.equal(s.ledger.machineHits, 6)
  assert.equal(s.ledger.handHits, 2)
})
test('缺偏心头、脏手、错签、冰沙、双人都不引导散单占轨', () => {
  const s = setup()
  prepare(s)
  const o = s.book.queue[0]
  const step = () => singlePressStep(s, o)
  assert.equal(step()[0], '加瓜')
  s.press.rim = false
  assert.ok(!step())
  s.press.rim = true
  s.clean.hands[0] = true
  assert.ok(!step())
  s.clean.hands[0] = false
  s.hands[0].label.void = true
  assert.ok(!step())
  assert.equal(singlePressOrder(s, { qty: 1, drink: 'slush' }), false)
  s.partner = { hands: [null, null] }
  assert.equal(singlePressOrder(s, o), false)
})

test('空扫、洗锤、停机和回位按实际按钮生效计数，中途接表不补启动', () => {
  const s = setup()
  delete s.ledger.machineLog
  act(s, '五杯锤', 0)
  tick(s, 0.4)
  assert.ok(!s.ledger.machineLog)
  tick(s, 4)
  s.counterInstalled = false
  prepare(s)
  act(s, '加瓜', 0)
  act(s, 3, 0)
  act(s, '五杯锤', 0)
  tick(s, 0.5)
  act(s, '计件器', 0)
  tick(s, 6)
  const log = s.ledger.machineLog
  assert.deepEqual(log.pressUse, { starts: 0, hits: 7, washes: 0 })
  act(s, '洗锤头', 0)
  act(s, '洗锤头', 0)
  tick(s, 4)
  act(s, 3, 0)
  act(s, '五杯锤', 1)
  act(s, '五杯锤', 1)
  tick(s, 4)
  assert.deepEqual(log.pressUse, { starts: 1, hits: 7, washes: 1 })
})

test('感应开关只付一次，单杯放稳才启动，读档补足八锤后立刻回家，不捣邻杯', () => {
  let s = setup()
  const cash = s.money
  for (const state of [true, false, true]) {
    act(s, '单杯感应', 0)
    assert.equal(s.press.trigger, state)
    assert.equal(s.money, cash - 26)
  }
  prepare(s)
  act(s, 3, 0)
  assert.equal(s.press.stage, 'idle')
  act(s, 3, 0)
  act(s, '加瓜', 0)
  s.slots[4] = { ...cup(), fruit: true, until: 300 }
  act(s, 3, 0)
  tick(s, 0.48)
  assert.equal(s.press.count, 1)
  assert.ok(s.press.single)
  assert.match(act(s, 3, 0), /抬起/)
  assert.match(act(s, '单杯感应', 1), /回位/)
  s = restore(JSON.parse(JSON.stringify(s)))
  tick(s, 2.7)
  assert.equal(s.press.stage, 'idle')
  assert.equal(s.slots[4].hits, 0)
  assert.equal(s.slots[3].hits, 8)
  assert.deepEqual(s.ledger.machineLog.rows.单杯感应, { touched: 1, sold: 0 })
  assert.equal(s.ledger.machineLog.pressUse.starts, 1)
})
test('感应启动后，撤签、取走换杯、按停、过期都中止，回位不会自启', () => {
  for (const mode of ['void', 'swap', 'stop', 'expiry']) {
    const s = setup('melon')
    act(s, '单杯感应', 0)
    for (const key of ['取杯', '标签机', '加瓜', 3]) act(s, key, 0)
    assert.ok(s.press.single)
    if (mode === 'swap') {
      act(s, 3, 0)
      act(s, 3, 0)
    } else if (mode === 'stop') act(s, '五杯锤', 1)
    else if (mode === 'void') s.slots[3].label.void = true
    else s.slots[3].until = s.time + 0.3
    tick(s, 8)
    assert.equal(s.press.count, 0, mode)
    assert.equal(s.press.stage, 'idle')
    assert.equal(s.ledger.machineLog.pressUse.starts, 1)
  }
})
test('旧菜单换名只合并当班销售，账款、昨日小票及二次恢复不变', () => {
  const s = setup()
  const before = s.money
  const old = { 手打西瓜柠檬茶: { cups: 2, cents: 1900 } }
  s.history = [{ day: 0, sales: structuredClone(old) }]
  s.ledger.sales = { ...old, 暴锤西瓜柠檬茶: { cups: 1, cents: 1000 } }
  for (let i = 0; i < 2; i++) restore(s)
  assert.deepEqual(s.history[0].sales, old)
  assert.deepEqual(s.ledger.sales, { 暴锤西瓜柠檬茶: { cups: 3, cents: 2900 } })
  assert.equal(s.money, before)
})

test('双席同时买感应，迟到的购买不能反手关机，隔店不能够到开关', () => {
  const s = room(setup())
  const id = '单杯感应'
  const buy = { id, h: 0, station: moduleLocation(s, id) }
  const before = s.money
  s.positions[1].x = 3
  assert.match(command(s, 1, buy), /远/)
  assert.equal(s.money, before)
  s.positions[1].x = -1.9
  s.positions[0].x = -1.2
  command(s, 1, buy)
  assert.equal(s.press.trigger, true)
  assert.match(command(s, 0, buy), /感应开关已变/)
  assert.equal(s.press.trigger, true)
  assert.equal(s.money, before - 26)
  command(s, 0, { ...buy, station: moduleLocation(s, id) })
  assert.equal(s.press.trigger, false)
})
