import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { visitorAt } from '../../src/visitors.js'
import { cup } from '../../src/prep.js'
import { buyShaker, shakerLight } from '../../src/shaker.js'
import {
  errorFor,
  flatFoam,
  foamDepth,
  foamHint,
  shakeCount,
  handPeriod,
} from '../../src/drinks.js'
function drink(drink = 'cloud') {
  return {
    ...cup(),
    tea: 220,
    milk: 130,
    sugar: 1,
    ice: true,
    iceAt: [0],
    lid: true,
    until: 120,
    label: { drink, ice: true, sugar: 1 },
  }
}
function strokes(s, n, h = 0) {
  for (let i = 0; i < n; i++) {
    act(s, '摇匀', h)
    tick(s, handPeriod)
  }
}
test('同底两杯，四下混匀，只有云顶继续打泡，消泡不分层', () => {
  const s = fresh()
  s.hands = [drink(), drink('latte')]
  const [a, b] = s.hands
  strokes(s, 4)
  assert.equal(foamDepth(a, s.time), 0)
  assert.equal(errorFor(a, a.label, s.time), flatFoam)
  assert.match(foamHint(a, s.time, 0), /继续打泡/)
  strokes(s, 8, 1)
  assert.equal(b.shakes, 4)
  assert.equal(errorFor(b, b.label, s.time), '')
  strokes(s, 4)
  assert.equal(a.shakes, 8)
  assert.equal(errorFor(a, a.label, s.time), '')
  assert.ok(foamDepth(a, s.time) > 0.035)
  const deadline = a.foamUntil
  tick(s, 21)
  strokes(s, 1)
  assert.equal(a.foamUntil, deadline)
  tick(s, 10)
  assert.equal(shakeCount(a, s.time), 4)
  assert.equal(errorFor(a, a.label, s.time), flatFoam)
  strokes(s, 4)
  assert.equal(errorFor(a, a.label, s.time), '')
  assert.equal(a.until, 120)
  assert.deepEqual(a.iceAt, [0])
})
test('半途交机跨过消泡边界，按首次落锤时间重算，重载后只补打泡段', () => {
  const s = fresh()
  s.money = 100
  buyShaker(s)
  s.hands[0] = drink()
  strokes(s, 6)
  assert.ok(foamDepth(s.hands[0], s.time) > 0)
  tick(s, 2.7)
  act(s, 11, 0)
  assert.equal(s.shaker.jobs[11].needed, 4)
  tick(s, 0.53)
  const t = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(t.slots[11].shakes, 6)
  tick(t, 0.53)
  assert.equal(shakerLight(t, 11), 'ready')
  assert.equal(t.slots[11].shakes, 8)
  assert.equal(t.shaker.finished, 1)
  tick(t, 31)
  assert.equal(shakerLight(t, 11), 'flat')
  act(t, 11, 0)
  act(t, 11, 0)
  assert.equal(t.shaker.jobs[11].needed, 4)
})
test('旧档默认下架，开卖后保留前四客，来客点半糖正常冰', () => {
  const s = fresh()
  delete s.book.off.cloud
  const t = restore(s)
  assert.equal(t.book.off.cloud, true)
  t.book.seed = 42
  const route = () => Array.from({ length: 300 }, (_, n) => visitorAt(t, n))
  const before = route()
  act(t, '上架cloud', 0)
  const after = route()
  assert.deepEqual(before.slice(0, 4), after.slice(0, 4))
  const choices = after.filter((v) => v.drink === 'cloud')
  assert.ok(choices.length)
  assert.ok(choices.every((v) => v.ice && v.sugar === 1))
  act(t, '下架cloud', 0)
  assert.deepEqual(route(), before)
})

test('珍珠云顶让出一勺的茶量，四下混匀，续四下打泡，超量不打泡', () => {
  for (const tea of [155, 175, 195, 196, 220]) {
    const s = fresh()
    const c = { ...drink('pearlCloud'), tea, pearls: 1 }
    s.hands[0] = c
    strokes(s, 4)
    assert.equal(c.foamUntil, undefined)
    strokes(s, 4)
    if (tea > 195) {
      assert.equal(c.shakes, 4)
      assert.equal(errorFor(c, c.label, s.time), '茶量不对')
      continue
    }
    assert.equal(c.shakes, 8)
    assert.equal(errorFor(c, c.label, s.time), '')
    assert.match(errorFor({ ...c, pearls: 0 }, c.label, s.time), /珍珠/)
    tick(s, 31)
    assert.equal(shakeCount(c, s.time), 4)
    strokes(s, 4)
    assert.equal(errorFor(c, c.label, s.time), '')
    assert.equal(c.until, 120)
  }
})
test('珍珠云顶保留原客加珠偏好，旧档默认下架，撤牌还原客流', () => {
  const old = fresh()
  delete old.book.off.pearlCloud
  const s = restore(old)
  assert.equal(s.book.off.pearlCloud, true)
  s.book.seed = 42
  const route = () => Array.from({ length: 300 }, (_, n) => visitorAt(s, n))
  const before = route()
  act(s, '上架pearlCloud', 0)
  const after = route()
  assert.ok(after.some((v) => v.drink === 'pearlCloud'))
  after.forEach((v, i) => {
    if (v.drink !== 'pearlCloud') return
    assert.equal(before[i].drink, 'boba')
    assert.ok(
      i >= 4 &&
        v.extraPearls === before[i].extraPearls &&
        v.sugar === 1 &&
        v.ice,
    )
  })
  act(s, '下架pearlCloud', 0)
  assert.deepEqual(route(), before)
})

test('双份云顶留足泡层，上限440毫升，消泡重摇不延长原料期限', () => {
  for (const tea of [110, 130, 150, 151]) {
    const s = fresh()
    const c = { ...drink('pearlCloud'), tea, pearls: 2 }
    c.label.extraPearls = true
    s.hands[0] = c
    strokes(s, 8)
    if (tea > 150) {
      assert.equal(c.shakes, 4)
      assert.equal(errorFor(c, c.label, s.time), '茶量不对')
      continue
    }
    assert.equal(c.shakes, 8)
    assert.equal(errorFor(c, c.label, s.time), '')
    assert.match(errorFor({ ...c, pearls: 1 }, c.label, s.time), /一勺/)
    tick(s, 31)
    assert.equal(shakeCount(c, s.time), 4)
    strokes(s, 4)
    assert.equal(errorFor(c, c.label, s.time), '')
    assert.equal(c.until, 120)
  }
})
