import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
import { stride } from '../../src/bands.js'
import {
  visitStation,
  routeAdvice,
  breakWalk,
  trackPad,
  confirmPickup,
  longestRoutes,
} from '../../src/station-walk.js'
import { room, command } from '../../src/coop.js'

function wear(s = fresh()) {
  s.money = 100
  act(s, '动线屏', 0)
  act(s, '当班手环', 0)
  return s
}
test('只计佩戴后相邻异站间的路，按方向分开，停在原地不算一趟', () => {
  const s = fresh()
  visitStation(s, 0, '出餐')
  wear(s)
  stride(s, 0, 4, 0)
  visitStation(s, 0, '取杯')
  visitStation(s, 0, '标签机')
  visitStation(s, 0, '取杯')
  stride(s, 0, 3, 4)
  visitStation(s, 0, '出餐')
  stride(s, 0, 0, 2)
  visitStation(s, 0, '取杯')
  stride(s, 0, 4, 0)
  visitStation(s, 0, '出餐')
  const b = s.bands[0]
  assert.deepEqual(b.current.routes, {
    '取杯 → 出餐': { count: 2, metres: 9 },
    '出餐 → 取杯': { count: 1, metres: 2 },
  })
  act(s, '动线留样', 0)
  stride(s, 0, 4, 0)
  visitStation(s, 0, '取杯')
  assert.equal(b.current.routes, undefined)
  stride(s, 0, 8, 0)
  visitStation(s, 0, '标签机')
  assert.deepEqual(
    longestRoutes(b).map((x) => x.name),
    ['取杯 → 出餐', '取杯 → 标签机', '出餐 → 取杯'],
  )
  assert.equal(longestRoutes(b)[0].now, undefined)
})
test('联机操作按席位记录。断线、读档和未识别目标截断往返，已走的路仍在', () => {
  let s = wear(room())
  const use = (seat, id) => command(s, seat, { id, h: 0 })
  use(0, '取杯')
  s.positions[1].x = -1.4
  use(1, '取杯')
  stride(s, 0, 2, 0)
  stride(s, 1, 0, 3)
  use(1, '加瓜')
  use(0, '标签机')
  breakWalk(s, 1)
  stride(s, 1, 4, 0)
  use(1, '暴锤')
  use(0, '动线屏')
  stride(s, 0, 1, 0)
  use(0, '暴锤')
  s = restore(JSON.parse(JSON.stringify(s)))
  for (const i of [0, 1]) {
    stride(s, i, 5, 0)
    use(i, '出餐')
  }
  assert.deepEqual(s.bands[0].current.routes, {
    '取杯 → 标签机': { count: 1, metres: 2 },
  })
  assert.deepEqual(s.bands[1].current.routes, {
    '取杯 → 加瓜': { count: 1, metres: 3 },
  })
  assert.equal(s.bands[1].current.metres, 12)
})
test('旧档不虚构上段，跨日保留前五，点屏回热图', () => {
  const s = wear()
  const b = s.bands[0]
  b.reference = { ...b.current, metres: 12 }
  assert.deepEqual(longestRoutes(b), [])
  for (const [i, id] of [
    3,
    1,
    '取杯',
    '加瓜',
    '暴锤',
    '分茶8',
    '单格加冰',
  ].entries()) {
    stride(s, 0, i, 0)
    visitStation(s, 0, id)
  }
  assert.equal(longestRoutes(b).length, 5)
  assert.equal(longestRoutes(b)[0].name, '右排 → 加冰')
  act(s, '工位路程', 0)
  assert.ok(b.details)
  act(s, '动线屏', 0)
  assert.equal(b.details, false)
  act(s, '打烊', 0)
  act(s, '次日', 0)
  assert.equal(s.day, 2)
  assert.equal(longestRoutes(b)[0].old.metres, 6)
  assert.equal(longestRoutes(b)[0].now, undefined)
})

function handoffShop() {
  const s = wear(room())
  for (const id of ['请店员', '阀旁接杯', '接单开关', '接单开关']) act(s, id, 0)
  tick(s, 1)
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  Object.assign(s.hands[0], { tea: 300, fruit: true, hits: 4, until: 150 })
  act(s, 1, 0)
  return s
}
test('客席从阀下交到绿垫，阿满实际接走才入账，工牌与两席手环独立留样', () => {
  let s = handoffShop()
  command(s, 1, { id: 1, h: 1 })
  stride(s, 1, 0.3, 0.4)
  command(s, 1, { id: 2, h: 1 })
  assert.equal(s.bands[1].current.pickups, undefined)
  tick(s, 12)
  const r = s.bands[1].current.pickups.阀右垫
  assert.equal(r.cups, 1)
  assert.equal(r.metres, 0.5)
  assert.ok(r.wait > 0 && r.wait < 12)
  assert.equal(s.bands[0].current.pickups, undefined)
  assert.equal(s.monitor.current.carry.near.starts, 1)
  assert.ok(s.monitor.current.carry.near.metres > 0)
  act(s, '当班手环', 0)
  act(s, '动线留样', 0)
  s = room(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(s.bands[1].reference.pickups.阀右垫, r)
  assert.equal(s.bands[1].current.pickups, undefined)
  act(s, '工位路程', 1)
  assert.equal(s.bands[1].details, 'pickups')
  act(s, '工位路程', 0)
  assert.equal(s.bands[1].details, true)
})
test('席位断开、改由同伴放回、交接中读档和跨段不拼接；原地递杯保留零米', () => {
  for (const mode of ['断开', '搭档', '读档', '跨段', '原地']) {
    let s = handoffShop()
    command(s, 0, { id: 1, h: 0 })
    if (mode === '断开') breakWalk(s, 0)
    if (mode === '跨段') stride(s, 0, 0.2, 0)
    command(s, 0, { id: 8, h: 0 })
    if (mode === '搭档') {
      command(s, 1, { id: 8, h: 0 })
      command(s, 1, { id: 8, h: 0 })
    }
    if (mode === '读档') s = room(JSON.parse(JSON.stringify(s)))
    if (mode === '跨段') act(s, '动线留样', 0)
    tick(s, 13)
    assert.equal(s.staff.served, 1)
    const b = s.bands[0]
    if (mode === '原地') {
      assert.equal(b.current.pickups.右排.metres, 0)
      act(s, '动线留样', 0)
      assert.equal(b.reference.pickups.右排.cups, 1)
    } else {
      assert.equal(b.current.pickups, undefined)
      assert.equal(b.reference?.pickups, undefined)
      assert.equal(s.bands[1].current.pickups, undefined)
    }
  }
})
test('当班手环能对比专程洗棒与台下按键的实际走动', () => {
  const s = wear()
  visitStation(s, 0, '捣棒')
  stride(s, 0, 3.86, 0)
  visitStation(s, 0, '清洗站')
  act(s, '动线留样', 0)
  visitStation(s, 0, '暴锤')
  stride(s, 0, 0.14, 0)
  visitStation(s, 0, '原位洗棒')
  const routes = longestRoutes(s.bands[0])
  assert.deepEqual(
    routes.map((r) => r.name),
    ['捣棒 → 清洗站', '暴锤 → 原位洗棒'],
  )
  assert.equal(routes[0].old.metres, 3.86)
  assert.equal(routes[1].now.metres, 0.14)
})
test('双放两杯各记交接，手环只走一趟，换卷也有工位', () => {
  const s = wear()
  function use(id, h = 0) {
    visitStation(s, 0, id)
    const finish = trackPad(s, 0, id, h)
    act(s, id, h)
    finish?.()
  }
  for (const h of [0, 1]) {
    s.slots[1] = { tea: 300, label: { n: h + 1 } }
    use(1, h)
  }
  stride(s, 0, 0, 3)
  use('双放11')
  for (const i of [11, 12]) confirmPickup(s, s.slots[i], i)
  stride(s, 0, 1, 0)
  visitStation(s, 0, '左盖仓')
  const a = s.bands[0].current
  assert.deepEqual(a.pickups.右排, { cups: 2, metres: 6, wait: 0 })
  assert.deepEqual(a.routes, {
    '阀下 → 右排': { count: 1, metres: 3 },
    '右排 → 压盖机': { count: 1, metres: 1 },
  })
})

test('手环连续记录手切、电切、取片、沿壁与左排启停清洗', () => {
  const s = wear()
  for (const id of [
    '收柠檬',
    '柠檬架',
    '电切一颗',
    '续切柠檬',
    '柠檬片',
    '捶皮',
    3,
    '五杯锤',
    3,
    '洗锤头',
  ]) {
    visitStation(s, 0, id)
    stride(s, 0, 1, 0)
  }
  const routes = s.bands[0].current.routes
  assert.deepEqual(routes['左排 → 五杯锤'], { count: 2, metres: 2 })
  for (const key of [
    '收柠檬 → 柠檬架',
    '柠檬架 → 切柠檬',
    '切柠檬 → 柠檬片',
    '柠檬片 → 捶皮',
    '捶皮 → 左排',
    '五杯锤 → 左排',
  ])
    assert.equal(routes[key].count, 1)
})
test('装袋回杯架途中摇匀不打断记录，优先推荐免费移动签机', () => {
  const s = wear()
  const b = s.bands[0]
  for (let i = 0; i < 3; i++) {
    visitStation(s, 0, '抽甲位0')
    stride(s, 0, 3, 0)
    visitStation(s, 0, '摇匀')
    visitStation(s, 0, '取杯')
    stride(s, 0, 1, 0)
    visitStation(s, 0, '标签机')
    if (i < 2) assert.equal(routeAdvice(s, b), undefined)
  }
  assert.equal(b.current.emptyRoutes['甲位 → 取杯'], 9)
  assert.match(routeAdvice(s, b), /按 F/)
  s.printerNear = true
  assert.match(routeAdvice(s, b), /装袋/)
})

test('搭档从阀下送到后场空台，手环和阿满工牌都不记成右排', () => {
  const s = handoffShop()
  act(s, '空台接杯', 1)
  command(s, 1, { id: 1, h: 1 })
  stride(s, 1, 2, 0)
  Object.assign(s.positions[1], { x: 2.35, z: 2.05 })
  command(s, 1, { id: 21, h: 1 })
  assert.ok(s.slots[21])
  tick(s, 12)
  assert.equal(s.bands[1].current.pickups.空台.metres, 2)
  assert.equal(s.bands[1].current.pickups.右排, undefined)
  assert.equal(s.monitor.current.carry.bench.starts, 1)
  assert.equal(s.monitor.current.carry.right.starts, 0)
})
