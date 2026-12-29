import { act } from '../../src/shop.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { room, command } from '../../src/coop.js'
import { trackPlaces } from '../../src/occupancy.js'
import { tick } from '../../src/shop.js'

function setup() {
  const s = room(),
    places = trackPlaces()
  const press = (seat, id, frame = places.snapshot(s)) => {
    const data = { id, h: 0, revision: frame[id] }
    return places.apply(s, data, seat, () => command(s, seat, data))
  }
  return { s, press, snapshot: () => places.snapshot(s) }
}
test('开门点两次只开一次，同一停单周期的旧命令不能跨越恢复接单', () => {
  const { s, press, snapshot } = setup()
  s.positions[0].x = 2.2
  const early = snapshot()
  assert.match(press(1, '接单开关', early), /开门/)
  assert.match(press(0, '接单开关', early), /接单中/)
  const taking = snapshot()
  press(0, '接单开关')
  const paused = snapshot()
  press(1, '接单开关')
  assert.match(press(0, '接单开关', taking), /状态已变/)
  assert.equal(s.book.accepting, true)
  assert.equal(s.book.queue.length, 1)
  press(0, '接单开关')
  assert.match(press(1, '接单开关', paused), /已停单/)
  assert.equal(s.book.accepting, false)
})
test('烧水、补水分开核对，正常蓄水不拦操作，感应器只付一次', () => {
  const { s, press, snapshot } = setup()
  const off = snapshot()
  press(0, '烧水机')
  assert.match(press(1, '烧水机', off), /烧水中/)
  const on = snapshot()
  tick(s, 2)
  assert.equal(s.boiler.litres, 1)
  press(1, '补水开关', off)
  assert.match(press(0, '补水开关', off), /已停补/)
  press(0, '烧水机', on)
  assert.equal(s.boiler.on, false)
  s.auto = true
  s.money = 50
  press(1, '杯签感应')
  assert.match(press(0, '杯签感应', on), /感应开/)
  assert.equal(s.sensor, true)
  assert.equal(s.money, 12)
})
test('以面板可触及的最近边缘判距，远处不能开单、放茶或付费', () => {
  const { s, press } = setup()
  s.tea = 3000
  s.auto = true
  s.money = 100
  s.positions[0].x = -4
  for (const id of [
    '烧水机',
    '补水开关',
    '茶阀',
    '小流量',
    '杯签感应',
    '接单开关',
    '接校庆',
    '推校庆',
  ])
    assert.match(press(0, id), /太远/, id)
  assert.equal(s.open, false)
  assert.equal(s.money, 100)
  assert.equal(s.phase, 'prep')
  s.positions[0].x = 0.65
  assert.match(press(0, '接单开关'), /开门/)
  s.positions[0].z = 2.6
  assert.match(press(0, '茶阀'), /太远/)
})
import { menuFaces, menuKey } from '../../src/counter-controls.js'
import { menu } from '../../src/drinks.js'
import { alternatives } from '../../src/suggestions.js'
import { moduleLocation } from '../../src/layout.js'
test('每块菜单牌的上下架、推荐、限售与让价共用实际落点和报价', () => {
  const s = room()
  s.blender = {}
  s.phase = 'service'
  assert.deepEqual(Object.keys(menuFaces).sort(), Object.keys(menu).sort())
  for (const [key, face] of Object.entries(menuFaces)) {
    const [x, , z] = face
    s.positions[0] = { x, z: z - 1.3 }
    s.positions[1] = { x: x < 0 ? 4 : -4, z: 1.54 }
    const step = (id) => ({ id, h: 0, station: moduleLocation(s, id) })
    for (const action of ['上架', '下架', '推荐', '限售', '共珠', '共奶']) {
      const id = action + key
      assert.equal(menuKey(id), key)
      assert.match(command(s, 1, step(id)), /太远/)
    }
    command(s, 0, step('上架' + key))
    const limit = step('限售' + key)
    command(s, 0, limit)
    assert.equal(s.book.remaining[key], 1)
    assert.match(command(s, 0, limit), /菜单已变/)
    command(s, 0, step('下架' + key))
    for (const to of alternatives[key]) {
      s.book.off[to] = false
      s.book.suggest = { [key]: to }
      delete s.book.concessions
      const quote = step('让价' + key + '>' + to)
      assert.equal(menuKey(quote.id), key)
      assert.match(command(s, 1, quote), /太远/)
      assert.match(command(s, 0, quote), /让 ¥1/)
      assert.match(command(s, 0, quote), /菜单已变/)
      assert.equal(s.book.concessions[key], 100)
    }
  }
  assert.equal(menuKey('让价pearlVelvet>不存在'), undefined)
})
test('两席在不同奶牌改共限也需重读，纯茶不能改奶额', () => {
  const s = room()
  act(s, '接单开关', 0)
  const [x, , z] = menuFaces.latte
  s.positions = [
    { x: x - 0.3, z: z - 1 },
    { x: x + 0.3, z: z - 1 },
  ]
  const step = (id) => ({ id, h: 1, station: moduleLocation(s, id) })
  const old = step('共奶boba')
  command(s, 0, step('共奶latte'))
  assert.equal(s.book.milkLimit, 1)
  assert.match(command(s, 1, old), /菜单已变/)
  command(s, 1, step('共奶boba'))
  act(s, '共奶jasmine', 1)
  assert.equal(s.book.milkLimit, 2)
})
test('双席改不同珍珠款时共用同一勺数，旧指令不重复放量', () => {
  const s = room()
  act(s, '接单开关', 0)
  act(s, '上架pearlSnow', 0)
  const step = (id) => ({ id, h: 1, station: moduleLocation(s, id) })
  const old = step('共珠pearlSnow')
  s.positions = ['boba', 'pearlSnow'].map((key) => {
    const [x, , z] = menuFaces[key]
    return { x, z: z - 1 }
  })
  command(s, 0, step('共珠boba'))
  assert.equal(s.book.pearlLimit, 1)
  assert.match(command(s, 1, old), /菜单已变/)
  command(s, 1, step('共珠pearlSnow'))
  assert.equal(s.book.pearlLimit, 2)
})
