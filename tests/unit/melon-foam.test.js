import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore, act, tick } from '../../src/shop.js'
import { visitorAt } from '../../src/visitors.js'
import { buyShaker, shakerLight } from '../../src/shaker.js'
import { foamRisk } from '../../src/packing.js'
import { errorFor } from '../../src/drinks.js'
import { cup } from '../../src/prep.js'

test('旧店自选上架，新客尝鲜保留原来的教学路线', () => {
  const shop = fresh()
  delete shop.book.off.melonFoam
  const s = restore(shop)
  assert.equal(s.book.off.melonFoam, true)
  s.book.seed = 42
  const route = () => Array.from({ length: 200 }, (_, n) => visitorAt(s, n))
  const before = route()
  act(s, '上架melonFoam', 0)
  const after = route()
  assert.deepEqual(before.slice(0, 4), after.slice(0, 4))
  assert.ok(after.some((v) => v.drink === 'melonFoam'))
  assert.equal(restore(s).book.off.melonFoam, false)
  act(s, '下架melonFoam', 0)
  assert.deepEqual(route(), before)
})
test('漏捣不能靠摇补救，合格瓜茶可机摇，装袋核单计入消泡', () => {
  const s = fresh()
  s.money = 100
  buyShaker(s)
  const label = { drink: 'melonFoam', ice: true, sugar: 1 }
  const c = {
    ...cup(),
    fruit: true,
    hits: 3,
    tea: 260,
    lid: true,
    ice: true,
    sugar: 1,
    until: 150,
    label,
  }
  s.hands[0] = c
  assert.match(act(s, '摇匀', 0), /没捣碎/)
  act(s, 11, 0)
  assert.equal(shakerLight(s, 11), 'reject')
  const good = { ...c, hits: 4 }
  s.hands[0] = good
  act(s, 12, 0)
  tick(s, 1.2)
  assert.equal(shakerLight(s, 12), 'ready')
  assert.equal(errorFor(good, label, s.time), '')
  assert.equal(foamRisk({ cups: [good] }, s.time + 30), good)
  tick(s, 30)
  assert.equal(shakerLight(s, 12), 'flat')
  act(s, 12, 0)
  act(s, 12, 0)
  tick(s, 1.2)
  assert.equal(shakerLight(s, 12), 'ready')
  assert.equal(good.until, 150)
})
