import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { stride, dwell } from '../../src/bands.js'

function equip(s) {
  s.money = 80
  act(s, '动线屏', 0)
  act(s, '当班手环', 0)
  assert.equal(s.money, 20)
  return s
}
test('手环需要动线屏，佩戴前与闭店后不补录', () => {
  const s = fresh()
  act(s, '当班手环', 0)
  assert.equal(s.bands, undefined)
  s.money = 59
  act(s, '动线屏', 0)
  act(s, '当班手环', 0)
  assert.equal(s.bands, undefined)
  stride(s, 0, 1, 1)
  s.money = 18
  act(s, '当班手环', 0)
  assert.equal(s.money, 0)
  assert.equal(s.bands[0].current.metres, 0)
  stride(s, 0, 3, 4)
  dwell(s, 0, { x: 4.1, z: 3.3 }, 0.1)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  stride(s, 0, 1, 1)
  dwell(s, 0, { x: -4.1, z: 0.85 }, 0.1)
  assert.equal(s.history[0].walks[0].metres, 5)
  act(s, '次日', 0)
  const b = s.bands[0]
  assert.equal(b.current.metres, 0)
  assert.equal(b.reference.metres, 5)
  assert.equal(b.reference.grid.at(-1), 0.1)
  assert.equal(b.reference.seconds, 0.1)
})
test('两个席位独立计量，切换屏幕和留样不影响其他人或日结', () => {
  let s = equip(room())
  s.positions[1].x = 0
  command(s, 1, { id: '取杯', h: 1 })
  command(s, 0, { id: '取杯', h: 0 })
  stride(s, 0, 2, 0)
  stride(s, 1, 1, 0)
  command(s, 0, { id: '取杯', h: 1 })
  stride(s, 0, 0, 3)
  command(s, 1, { id: '动线留样', h: 0 })
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(s.bands[0].reference.distances, [0, 2, 0, 3, 0])
  assert.equal(s.bands[1].current.metres, 1)
  command(s, 1, { id: '当班手环', h: 0 })
  assert.equal(s.monitor.channel, 2)
  command(s, 1, { id: '动线留样', h: 0 })
  command(s, 1, { id: '动线屏', h: 0 })
  stride(s, 1, 1, 0)
  assert.equal(s.bands[1].review, true)
  assert.deepEqual(s.bands[1].reference.distances, [0, 0, 1, 0, 0])
  assert.equal(s.ledger.walks[1].metres, 2)
  assert.equal(s.ledger.walks[0].metres, 5)
  command(s, 1, { id: '当班手环', h: 0 })
  assert.equal(s.monitor.channel, 0)
  assert.equal(s.ledger.flows.设备, -6000)
})
test('搬冰台的搭档和搬瓜箱的店主各自记重物，停留时间按位置累计', () => {
  const s = equip(room())
  act(s, '订瓜', 0)
  s.supply.eta = 0
  command(s, 0, { id: '收货', h: 0 })
  command(s, 1, { id: '加冰', h: 0, move: true })
  stride(s, 0, 0, 2)
  stride(s, 1, 1, 0)
  command(s, 1, { id: '后台', h: 0, move: true })
  stride(s, 1, -1, 0)
  dwell(s, 1, { x: 1, z: 1 }, 0.1)
  dwell(s, 1, { x: 1, z: 1 }, 0.2)
  assert.deepEqual(s.bands[0].current.distances, [0, 0, 0, 0, 2])
  const b = s.bands[1].current
  assert.deepEqual(b.distances, [1, 0, 0, 0, 1])
  assert.equal(
    b.grid.reduce((sum, c) => sum + c),
    b.seconds,
  )
  assert.equal(s.ledger.walks[1].free, 1)
})
test('共用茶阀时两位玩家分开计时，跨区、关阀、留样和恢复', () => {
  let s = equip(room())
  const near = { x: 0.4, z: 1.54 },
    far = { x: 0, z: 2.2 }
  s.tea = 3000
  s.teaDate = 200
  act(s, '茶阀', 0)
  dwell(s, 0, near, 1)
  dwell(s, 1, far, 1)
  stride(s, 0, 1, 0)
  dwell(s, 0, { x: 1.4, z: 1.54 }, 0.5)
  act(s, '茶阀', 0)
  dwell(s, 0, near, 2)
  act(s, '动线留样', 0)
  s = restore(JSON.parse(JSON.stringify(s)))
  const [a, b] = s.bands
  assert.equal(a.reference.valveNear, 1)
  assert.equal(a.reference.valveAway, 0.5)
  assert.equal(a.reference.seconds, 3.5)
  assert.equal(b.current.valveAway, 1)
  assert.equal(b.current.valveNear, undefined)
  assert.equal(a.current.valveNear, undefined)
})
