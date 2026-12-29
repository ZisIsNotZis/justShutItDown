import { yieldPeak } from '../../src/motion-grid.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { five } from '../../tools/sim/simulate-motion.mjs'
import { room, command } from '../../src/coop.js'
import { perCup } from '../../src/motion.js'
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' / ' + b)
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function run(back) {
  const s = five(back)
  act(s, '动线屏', 0)
  act(s, '请店员', 0)
  for (let i = 0; i < 400 && s.staff.served < 5; i++) tick(s, 0.1)
  const a = s.monitor.current
  assert.equal(a.cups, 5)
  assert.equal(
    a.grid.reduce((x, y) => x + y),
    a.steps,
  )
  near(
    a.distances.reduce((x, y) => x + y),
    s.staff.walked,
  )
  near(a.metres, s.staff.walked)
  assert.equal(s.money, 69)
  return a
}
test('同样五杯，冰台搬到后台后工牌能分辨多走在哪两段', () => {
  const front = run(false),
    back = run(true)
  assert.deepEqual(front.stations, { 加冰: '右一', 封杯: '右二' })
  assert.deepEqual(back.stations, { 加冰: '后台', 封杯: '右二' })
  for (const i of [0, 3, 4]) near(front.distances[i], back.distances[i])
  for (const i of [1, 2]) assert.ok(front.distances[i] < back.distances[i])
  console.log('各段米数', front.distances, back.distances)
  assert.equal(perCup(front), '3.0 米/杯')
  assert.equal(perCup(back), '4.6 米/杯')
})
test('只记安装以后的近身受阻和实走，不追溯早先交杯', () => {
  let s = five()
  act(s, '请店员', 0)
  while (s.staff.served === 0 && s.time < 15) tick(s, 0.1)
  assert.equal(s.staff.served, 1)
  assert.equal(s.ledger.motion, undefined)
  const before = s.staff.walked
  act(s, '动线屏', 0)
  tick(s, 2, [
    { x: 1.44, z: 1.12 },
    { x: 1.99, z: 1.12 },
  ])
  assert.equal(s.monitor.current.blocked, 20)
  assert.equal(yieldPeak(s.monitor.current), undefined)
  assert.equal(s.monitor.current.metres, 0)
  s = reload(s)
  tick(s, 25)
  assert.equal(s.monitor.current.cups, 4)
  near(s.monitor.current.metres, s.staff.walked - before)
  assert.equal(s.ledger.motion.blocked, 20)
})
test('换段后旧热图固定，查看旧段不暂停记录，闭店日结覆盖两段，次日保留最后有效段', () => {
  let s = five()
  act(s, '动线屏', 0)
  act(s, '请店员', 0)
  tick(s, 7)
  act(s, '动线留样', 0)
  const a = structuredClone(s.monitor.reference)
  assert.ok(a.cups > 0 && a.cups < 5)
  act(s, '动线屏', 0)
  tick(s, 18)
  assert.ok(s.monitor.review)
  assert.deepEqual(s.monitor.reference, a)
  assert.equal(s.monitor.current.cups + a.cups, 5)
  s = reload(s)
  act(s, '撤冰清洗', 0)
  tick(s, 2.1)
  const b = structuredClone(s.monitor.current)
  act(s, '打烊', 0)
  assert.equal(s.history[0].motion.cups, 5)
  near(s.history[0].motion.metres, a.metres + b.metres)
  act(s, '次日', 0)
  assert.deepEqual(s.monitor.reference, b)
  assert.equal(s.monitor.current.steps, 0)
  assert.equal(s.monitor.current.day, 2)
  assert.equal(s.monitor.review, false)
  tick(s, 20)
  assert.equal(s.monitor.current.steps, 0)
  assert.equal(s.ledger.motion, undefined)
})
test('现金不足、持杯和联机重复购买不会多扣，没交杯不能覆盖对照', () => {
  const s = room(fresh())
  act(s, '动线屏', 0)
  assert.equal(s.monitor, undefined)
  s.money = 100
  act(s, '取杯', 0)
  act(s, '动线屏', 0)
  assert.equal(s.monitor, undefined)
  command(s, 1, { id: '动线屏', h: 0 })
  command(s, 0, { id: '动线屏', h: 1 })
  assert.equal(s.ledger.flows.设备, -4200)
  act(s, '请店员', 1)
  tick(s, 1)
  act(s, '动线留样', 1)
  assert.equal(s.monitor.reference, undefined)
})

test('工牌只记冰台受阻改道的脚步，缺冰取冰不计入，留样和读档隔离', () => {
  for (const empty of [true, false]) {
    const s = five()
    if (empty) s.ice.bin = 0
    act(s, '动线屏', 0)
    act(s, '请店员', 0)
    tick(s, 18, { x: 1.1, z: 1.57, yaw: 0 })
    tick(s, 27)
    const m = s.monitor.current
    assert.equal(m.cups, 5)
    assert.ok(m.directIce > 0)
    assert.equal((m.iceDetour ?? 0) > 0, !empty)
    assert.ok((m.iceDetour ?? 0) <= m.metres)
    act(s, '动线留样', 0)
    const copy = reload(s)
    assert.equal(copy.monitor.current.iceDetour, undefined)
    assert.equal(copy.monitor.reference.iceDetour, m.iceDetour)
  }
})
import { jointMorning } from '../../tools/sim/simulate-200.mjs'
import { teaStops } from '../../src/staff-tea.js'
import { prepRoutes } from '../../src/motion.js'
test('订茶位堵住，工牌从安装开始记，读档续记，放行后停止累计受阻', () => {
  let s = jointMorning()
  for (const [id, h] of [
    ['备茶桶', 0],
    ['空桶自补', 0],
    ['备桶提篮器', 0],
    ['请店员', 0],
    ['请备料员', 0],
    ['店员备瓜', 1],
    ['备桶提篮器', 1],
    ['店员管茶', 1],
    ['接校庆', 0],
    ['接单开关', 0],
    ['接单开关', 0],
  ])
    act(s, id, h)
  const [x, z] = teaStops.订茶
  tick(s, 1, { x, z })
  assert.equal(s.ledger.prepMotion, undefined)
  act(s, '动线屏', 0)
  tick(s, 2, { x, z })
  act(s, '接杯明细', 1)
  s = reload(s)
  assert.equal(s.monitor.details, 'prep')
  tick(s, 2, { x, z })
  tick(s, 12)
  const p = s.ledger.prepMotion
  assert.equal(p.blocked, 40)
  assert.equal(p.longest.ticks, 40)
  assert.equal(yieldPeak(p).ticks, 40)
  assert.match(yieldPeak(p).label, /店主让开可通/)
  assert.equal(p.streak, undefined)
  assert.equal(prepRoutes(p)[0][0], '订茶')
  near(p.metres, s.prepper.walked)
  assert.ok(p.metres > 0)
  act(s, '接杯明细', 0)
  assert.equal(s.monitor.details, true)
})
test('小禾当班工牌进日结，醒来清空当班记录，昨日不受影响', () => {
  const s = five()
  act(s, '动线屏', 0)
  act(s, '请店员', 0)
  act(s, '请备料员', 0)
  tick(s, 30)
  act(s, '撤冰清洗', 0)
  tick(s, 2.1)
  const recorded = structuredClone(s.ledger.prepMotion)
  assert.ok(recorded?.steps)
  act(s, '打烊', 0)
  assert.deepEqual(s.history[0].prepMotion, recorded)
  act(s, '次日', 0)
  assert.equal(s.ledger.prepMotion, undefined)
  tick(s, 2)
  assert.deepEqual(s.history[0].prepMotion, recorded)
})
