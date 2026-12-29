import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore } from '../../src/shop.js'
import {
  moveStation,
  initialLayout,
  landing,
  padOpen,
  stationPoint,
  fruitDocked,
} from '../../src/layout.js'
test('旧档补齐布局，两手搬运不能出杯，搬到一半可读档', () => {
  const s = fresh()
  delete s.layout
  restore(s)
  assert.deepEqual(s.layout, initialLayout)
  act(s, '取杯', 1)
  moveStation(s, '加瓜')
  assert.equal(s.moving, null)
  s.hands[1] = null
  moveStation(s, '加瓜')
  act(s, '取杯', 1)
  assert.deepEqual(s.hands, [null, null])
  const t = restore(JSON.parse(JSON.stringify(s)))
  moveStation(t, '左二')
  moveStation(t, '出餐')
  assert.equal(t.moving, '加瓜')
  moveStation(t, '后台')
  assert.equal(t.moving, null)
  assert.equal(t.layout.加瓜, '后台')
  assert.equal(s.layout.加瓜, '左一')
})
test('所有可达布局只有一个空位，搬回原位和跨日不丢设备', () => {
  const s = fresh()
  const seen = new Set()
  function visit() {
    const key = JSON.stringify(s.layout)
    if (seen.has(key)) return
    seen.add(key)
    const names = Object.keys(initialLayout)
    assert.equal(new Set(Object.values(s.layout)).size, 4)
    assert.equal(s.slots.filter((_, i) => padOpen(s, i)).length, 15)
    for (const name of names) {
      const from = s.layout[name]
      const to = ['左一', '左二', '右一', '右二', '后台'].find(
        (id) => !Object.values(s.layout).includes(id),
      )
      moveStation(s, name)
      moveStation(s, to)
      visit()
      moveStation(s, name)
      moveStation(s, from)
    }
  }
  visit()
  assert.equal(seen.size, 120)
  moveStation(s, '封杯')
  moveStation(s, '后台')
  s.phase = 'closed'
  act(s, '次日', 0)
  assert.equal(s.layout.封杯, '后台')
})
test('黄牌预览不改旧位，读档放下后保留冰勺间距', () => {
  const s = fresh()
  moveStation(s, '加冰')
  for (let i = 0; i < 4; i++) moveStation(s, '右一', 1)
  assert.equal(landing(s, '右一').cm, 8)
  assert.deepEqual(stationPoint(s, '加冰'), [1.1, 0])
  const t = restore(JSON.parse(JSON.stringify(s)))
  moveStation(t, '右一')
  assert.equal(t.offsets.加冰, 8)
  assert.equal(t.slide, undefined)
  moveStation(t, '封杯')
  moveStation(t, '右二', -1)
  assert.equal(landing(t, '右二').cm, 0)
})
test('右二移到最左，冰台仍能回位，接瓜口只容一格误差', () => {
  const s = fresh()
  for (const [name, key, n] of [
    ['加冰', '后台', 0],
    ['封杯', '右二', -3],
    ['加冰', '右一', 1],
    ['加瓜', '左一', 1],
    ['加瓜', '左一', 1],
  ]) {
    moveStation(s, name)
    for (let i = 0; i < Math.abs(n); i++) moveStation(s, key, Math.sign(n))
    moveStation(s, key)
    if (name === '加瓜') assert.equal(fruitDocked(s), s.offsets.加瓜 === 4)
  }
  assert.deepEqual(s.offsets, { 封杯: -8, 加瓜: 8 })
  assert.equal(fruitDocked(s), false)
})

test('五个工位只多出两杯，挪台先腾杯，跨日不搬动余杯', () => {
  let s = fresh()
  for (const h of [0, 1]) act(s, '取杯', h)
  assert.match(act(s, '双放17', 0), /设备/)
  assert.match(act(s, 17, 0), /设备/)
  assert.ok(s.hands.every(Boolean))
  act(s, '双放21', 0)
  assert.ok(s.slots[21] && s.slots[22])
  moveStation(s, '加冰')
  assert.match(moveStation(s, '后台'), /先移走/)
  assert.equal(s.moving, '加冰')
  moveStation(s, '右一')
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '双取21', 0)
  for (const h of [0, 1]) act(s, 3 + h, h)
  moveStation(s, '加冰')
  moveStation(s, '后台')
  act(s, '双取3', 0)
  act(s, '双放17', 0)
  assert.ok(s.slots[17] && s.slots[18])
  assert.match(act(s, '双取21', 0), /设备/)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  act(s, '次日', 0)
  assert.equal(s.layout.加冰, '后台')
  assert.ok(s.slots[17] && s.slots[18])
})
test('先清台再放设备，不能遮住散落珍珠和瓜汁', () => {
  const s = fresh()
  s.clean.pearls = { 21: 1 }
  s.clean.splashes = { 22: { ml: 30 } }
  moveStation(s, '取杯')
  assert.match(moveStation(s, '后台'), /先擦净/)
  moveStation(s, '左二')
  act(s, '抹布', 0)
  for (const i of [21, 22]) act(s, i, 0)
  act(s, '抹布', 0)
  moveStation(s, '取杯')
  moveStation(s, '后台')
  assert.equal(s.layout.取杯, '后台')
})

test('后架只能寄放，不能穿过上层分茶或锤杯，搬到前台可以继续做', () => {
  const s = fresh()
  act(s, '取杯', 0)
  act(s, 21, 0)
  act(s, '取杯', 1)
  s.hands[1].tea = 300
  act(s, '分茶21', 1, 0.1)
  assert.equal(s.hands[1].tea, 300)
  assert.equal(s.slots[21].tea, 0)
  act(s, '捣棒', 0)
  assert.match(act(s, 21, 0), /上层珍珠架/)
  act(s, '捣棒', 0)
  act(s, 21, 0)
  act(s, 5, 0)
  act(s, '分茶5', 1, 0.1)
  assert.equal(s.slots[5].tea, 16)
})

test('前后两排的拉近方向相反，读档保留两个方向，回到居中可重新接瓜', () => {
  const s = fresh()
  moveStation(s, '加瓜')
  for (let i = 0; i < 4; i++) moveStation(s, '左一', -1, true)
  moveStation(s, '左一', 1)
  assert.equal(landing(s, '左一').depth, -12)
  const t = restore(JSON.parse(JSON.stringify(s)))
  moveStation(t, '左一')
  assert.deepEqual(stationPoint(t, '加瓜'), [-2.36, -0.12])
  assert.equal(fruitDocked(t), false)
  moveStation(t, '加瓜')
  for (let i = 0; i < 2; i++) moveStation(t, '左一', 1, true)
  moveStation(t, '左一')
  assert.ok(fruitDocked(t))
  moveStation(t, '加瓜')
  for (let i = 0; i < 3; i++) moveStation(t, '后台', 1, true)
  moveStation(t, '后台', 1)
  moveStation(t, '后台')
  assert.deepEqual(stationPoint(t, '加瓜'), [2.23, 3.13])
  assert.equal(fruitDocked(t), false)
})
