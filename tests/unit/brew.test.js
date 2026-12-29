import { lastBrewReview } from '../../src/brew.js'
import { heatWater } from '../../src/simulate-prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, tick, act, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
test('160 个联机帧到点提篮，两席同时操作只得一桶茶', () => {
  const s = room()
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  for (let i = 0; i < 159; i++) tick(s, 0.05)
  assert.match(act(s, '泡茶', 0), /浸泡/)
  tick(s, 0.05)
  assert.match(act(s, '茶阀', 0), /提篮/)
  assert.equal(s.open, false)
  const t = reload(s)
  command(t, 1, { id: '泡茶', h: 0 })
  act(t, '泡茶', 0)
  assert.equal(t.tea, 3000)
  assert.equal(t.ledger.flows.茶底, -300)
  assert.equal(t.brew, 0)
})
test('捧杯不能提篮，延迟过滤不续期，错过窗口整桶记损', () => {
  const s = fresh()
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 47)
  act(s, '取杯', 0)
  act(s, '泡茶', 0)
  assert.equal(s.tea, 0)
  assert.match(act(s, '打烊', 1), /提篮/)
  const t = reload(s)
  act(s, '泡茶', 1)
  assert.equal(s.teaDate, 374)
  tick(t, 1)
  assert.match(act(t, '泡茶', 1), /泡苦/)
  assert.equal(t.tea, 0)
  assert.equal(t.ledger.wasteTea, 3000)
  act(t, '取茶渣', 1)
  act(t, '倒掉', 1)
  act(t, '清洗站', 1)
  tick(t, 2)
  act(t, '茶包', 1)
  act(t, '泡茶', 1)
  assert.equal(t.brew, 8)
})
test('提篮器安装后可跨日，无人照看仍在浸泡完成时起算茶期', () => {
  const s = fresh()
  act(s, '自动提篮', 0)
  assert.ok(!s.autoLift)
  s.money = 50
  act(s, '自动提篮', 0)
  act(s, '自动提篮', 1)
  assert.equal(s.money, 14)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 3)
  const t = reload(s)
  tick(t, 117)
  assert.equal(t.tea, 3000)
  assert.equal(t.teaDate, 374)
  assert.equal(t.ledger.wasteTea, 0)
})

test('泡苦的整桶只计报废，不能当收工余茶重复归因', () => {
  const s = fresh()
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 48)
  act(s, '泡茶', 0)
  act(s, '取茶渣', 0)
  act(s, '倒掉', 0)
  act(s, '清洗站', 0)
  act(s, '扎袋', 0)
  act(s, '厨余桶', 0)
  act(s, '清洗站', 0)
  act(s, '烧水机', 0)
  tick(s, 2)
  act(s, '打烊', 0)
  const d = s.history[0]
  assert.equal(d.closingTea, 0)
  assert.equal(d.wasteTea, 3000)
  assert.deepEqual(d.teaLoss, { bitter: 3000 })
  assert.match(d.quote, /主桶泡苦了 3 升/)
  assert.doesNotMatch(d.quote, /小袋/)
})

test('旧档已装电机只从这次提篮开始计，不补扣购机费', () => {
  const s = fresh()
  s.autoLift = true
  heatWater(s)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 7.9)
  const t = reload(s)
  tick(t, 0.11)
  assert.equal(t.liftMeter.cycles, 1)
  assert.equal(t.ledger.baskets.main.meter.paid, undefined)
  assert.equal(t.ledger.flows.设备, undefined)
  assert.equal(t.tea, 3000)
})
test('泡苦损耗只进弃茶一次，过浸后的弃茶不算正常提篮', () => {
  const s = fresh()
  heatWater(s)
  act(s, '小茶包', 0)
  act(s, '泡茶', 0)
  tick(s, 49)
  act(s, '泡茶', 0)
  act(s, '泡茶', 0)
  assert.deepEqual(s.ledger.baskets.main, {
    manual: 0,
    automatic: 0,
    bitter: 1000,
  })
  assert.equal(s.ledger.wasteTea, 1000)
})
test('末桶复盘按整升取袋，过界一滴也算，双桶或旧档不猜', () => {
  const s = { batch: 3000, tea: 2000 - 1e-10 }
  assert.deepEqual(lastBrewReview(s), {
    litres: 3,
    drawn: 1000,
    needed: 1,
    cents: 200,
  })
  s.tea = 1999.99
  assert.deepEqual(lastBrewReview(s), {
    litres: 3,
    drawn: 1001,
    needed: 2,
    cents: 100,
  })
  assert.equal(lastBrewReview({ ...s, tea: 999.99 }), undefined)
  assert.equal(lastBrewReview({ ...s, reserve: { tea: 0 } }), undefined)
  assert.equal(lastBrewReview({ tea: 2000 }), undefined)
})
