import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore, tick, act } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { moveStation } from '../../src/layout.js'
import { prepareFive, resetStations } from '../../src/simulate-prep.js'
import { coolingLeft, lotStamp } from '../../src/fruit-cooling.js'
import { guide } from '../../src/guide.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' / ' + b)
function cool(s) {
  act(s, '保冷冰', 1)
  assert.equal(guide(s)[0], '加瓜')
  assert.match(act(s, '加瓜', 1), /隔层装冰/)
}
test('同一颗瓜等四分半，隔层保冷保住回台的四份，舀进杯子或端盆立即离冷', () => {
  const s = fresh()
  prepareFive(s)
  const warm = reload(s)
  cool(s)
  tick(s, 60)
  act(s, '取杯', 0)
  act(s, '加瓜', 0)
  act(s, '瓜盆', 1)
  const date = s.hands[0].until
  assert.equal(s.hands[1].count, 4)
  tick(s, 20)
  act(s, '瓜盆', 1)
  const t = reload(s)
  tick(t, 190)
  tick(warm, 270)
  near(t.hands[0].until, date)
  near(t.fruitDates[0], date + 20)
  assert.equal(t.fruitDates.length, 4)
  assert.ok(t.fruitDates[0] > t.time)
  assert.ok(warm.fruitDates[0] < warm.time)
  act(warm, '加瓜', 0)
  assert.equal(warm.ledger.wasteFruit, 5)
  assert.equal(t.ledger.fruitIce, 4)
  assert.equal(coolingLeft(t), 0)
})
test('早已到期的瓜不能复活，一秒余期在冰上最多撑两秒', () => {
  const s = fresh()
  s.melon = 3
  s.fruitDates = [-1, 1, 80]
  cool(s)
  const t = reload(s)
  tick(t, 3)
  tick(s, 1.9)
  assert.ok(s.fruitDates[1] > s.time)
  tick(s, 1.1)
  assert.deepEqual(t.fruitDates, [-1, 2, 81.5])
  assert.deepEqual(t.fruitDates, s.fruitDates)
  act(t, '加瓜', 0)
  assert.equal(t.melon, 1)
})
test('切配机按每份实际落台时间保冷，搬台后砧板旁接瓜盒不受益', () => {
  const s = fresh()
  s.money = 60
  act(s, '切配机', 0)
  act(s, '取瓜', 0)
  act(s, '洗瓜', 0)
  tick(s, 2)
  act(s, '洗瓜', 0)
  act(s, '切瓜', 0)
  cool(s)
  const small = reload(s),
    moved = reload(s)
  moveStation(moved, '加瓜')
  moveStation(moved, '后台')
  tick(s, 10)
  tick(moved, 10)
  for (let i = 0; i < 100; i++) tick(small, 0.1)
  assert.equal(s.melon, 5)
  assert.equal(moved.prep.catchDates.length, 5)
  for (let i = 0; i < 5; i++) {
    near(s.fruitDates[i], small.fruitDates[i])
    near(s.fruitDates[i], moved.prep.catchDates[i] + (10 - (7 - i) * 0.32) / 2)
  }
  act(moved, '接瓜盒', 0)
  act(moved, '加瓜', 0)
  const before = moved.fruitDates[0]
  tick(moved, 4)
  near(moved.fruitDates[0], before + 2)
})
test('双人共桶，脏手拒取，半融减时，冰盒满也可备冰，保冷中不可重复加冰', () => {
  const s = room()
  s.clean.hands[0] = true
  act(s, '保冷冰', 0)
  assert.equal(s.ice.reserve, 24)
  assert.match(command(s, 1, { id: '保冷冰', h: 1 }), /太远/)
  s.positions[1].x = -2.775
  command(s, 1, { id: '保冷冰', h: 1 })
  act(s, '保冷冰', 1)
  assert.equal(s.hands[1], null)
  assert.equal(s.ice.reserve, 20)
  tick(s, 60)
  command(s, 1, { id: '加瓜', h: 1 })
  near(coolingLeft(s), 60)
  act(s, '保冷冰', 1)
  assert.match(act(s, '加瓜', 1), /还有冰/)
  assert.equal(s.hands[1].count, 4)
  tick(s, 121)
  assert.match(act(s, '加瓜', 1), /融水/)
  assert.equal(guide(s)[0], '加冰')
  act(s, '加冰', 1)
  assert.equal(s.ledger.wasteIce, 4)
  assert.equal(s.ledger.fruitIce, 4)
})
test('大桶先装隔层再补前台，收班排空，隔夜不留冷量', () => {
  const s = fresh()
  s.ice.bin = 0
  act(s, '制冰机', 0)
  act(s, '加瓜', 0)
  assert.equal(s.hands[0].count, 8)
  assert.equal(s.hands[0].iceAt.length, 8)
  act(s, '加冰', 0)
  assert.equal(s.ice.bin, 8)
  resetStations(s)
  assert.ok(coolingLeft(s) > 0)
  const msg = act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', msg)
  assert.equal(coolingLeft(s), 0)
  assert.equal(s.ledger.wasteIce, 8)
  act(s, '次日', 0)
  assert.equal(coolingLeft(s), 0)
})
test('冷量消耗时联机延迟不换批，第一次撤下后旧包不能撤走第二批', () => {
  const s = room()
  s.positions[0].x = -2.4
  s.fruitDates = [10, 10, 12]
  s.melon = 3
  act(s, '保冷冰', 1)
  act(s, '加瓜', 1)
  tick(s, 0.1)
  const packet = { id: '撤临期瓜', h: 0, fruitLot: lotStamp(s) }
  tick(s, 0.17)
  assert.match(command(s, 0, packet), /撤瓜 2 份/)
  assert.match(command(s, 0, packet), /已换/)
  assert.equal(s.melon, 1)
})
