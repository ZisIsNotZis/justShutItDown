import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { cardText } from '../../src/handbook.js'
import { shoot, prepareShoot, firstVisit } from '../../tools/sim/simulate-photo.mjs'
import {
  ingredientError,
  snowHint,
  stratified,
  volume,
  errorFor,
} from '../../src/drinks.js'
import { prepDemand } from '../../src/prep-screen.js'
import { visitorAt } from '../../src/visitors.js'
import { pearlCounter } from '../../tools/pearl-velvet.mjs'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))

test('先捣后加珠，两款共享瓜奶底，旧店不自动开卖，新口味由菜单控制', () => {
  const s = fresh()
  for (const [key, seed] of [
    ['pearlPink', 33],
    ['pearlSunset', 61],
  ]) {
    delete s.book.off[key]
    const t = reload(s)
    t.book.seed = seed
    assert.equal(t.book.off[key], true)
    const before = visitorAt(t, 4)
    act(t, '上架' + key, 0)
    assert.equal(visitorAt(t, 4).drink, key)
    assert.match(cardText(key).flat().join(''), /捣完再下一勺珍珠/)
    act(t, '下架' + key, 0)
    assert.deepEqual(visitorAt(t, 4), before)
  }
})
test('第一锤砸到珠子，换签、读档、补料与摇匀都不能复原', () => {
  let s = pearlCounter(61, 'pearlSunset')
  for (const k of ['取杯', '标签机', '珍珠锅', '加瓜']) act(s, k, 0)
  assert.match(act(s, '暴锤', 0), /珍珠也锤裂/)
  s = reload(s)
  const c = s.hands[0]
  assert.match(snowHint(c), /锤裂/)
  assert.match(ingredientError(c, c.label), /锤裂/)
  assert.match(errorFor({ ...c, shakes: 4 }, { drink: 'pearlPink' }), /锤裂/)
  assert.equal(c.pearls, 1)
  assert.equal(volume(c), 145)
})
test('设计部回访，四杯有两杯加珠，误摇改贴二号后原签重做，打包交齐', () => {
  let s = shoot(true)
  assert.deepEqual(prepDemand(s), {
    cups: 4,
    tea: 650,
    milk: 520,
    pearls: 2,
    fruit: 2,
    sugar: 8,
    ice: 4,
  })
  const before = s.kitchen.pot.left
  prepareShoot(s)
  assert.equal(s.kitchen.pot.left, before - 2)
  assert.equal(s.tea, 2350)
  const [a, b] = s.slots.slice(8, 10)
  assert.ok(stratified(a))
  assert.equal(volume(a), 460)
  assert.equal(volume(b), 460)
  assert.match(snowHint({ ...a, shakes: 1 }), /可换全糖正常冰珍珠西瓜鲜奶茶签/)
  assert.equal(b.shakes, 4)
  assert.equal(errorFor(b, b.label), '')
  for (const k of ['打包袋', 9, 11, 10, 8, '甲位']) act(s, k, 0)
  s = reload(s)
  tick(s, s.book.queue[0].pickupAt - s.time + 3.02)
  assert.equal(s.served, 4)
  assert.equal(s.ledger.flows.售茶, 4400)
  assert.equal(s.ledger.errors, 0)
})
test('约拍时拍板，后来撤牌不暗改预订', () => {
  const s = firstVisit(0, false, true)
  act(s, '下架pearlSunset', 0)
  assert.deepEqual(
    reload(s).book.photo.party.map((x) => x.drink),
    ['pearlSunset', 'pearlPink', 'snow', 'latte'],
  )
})

for (const [key, seed, price] of [
  ['pearlPink', 35, 1300],
  ['pearlSunset', 205, 1400],
])
  test(key + ' 双珠瓜奶实际来客，读档后改用小份茶，分层和摇匀分别交付', () => {
    let s = pearlCounter(seed, key)
    const use = (id, h = 0) => act(s, id, h)
    assert.equal(s.book.queue[0].extraPearls, true)
    for (const id of [
      '鲜奶',
      '取杯',
      '标签机',
      '加瓜',
      '暴锤',
      '暴锤',
      '暴锤',
      '暴锤',
      '珍珠锅',
    ])
      use(id)
    s = reload(s)
    const c = s.hands[0]
    const layered = key === 'pearlSunset'
    if (layered) assert.match(snowHint(c), /再加一勺/)
    use('珍珠锅')
    for (let n = 0; n < c.label.sugar; n++) use('糖泵')
    use('鲜奶')
    use('加冰')
    use(2)
    use('取杯', 1)
    use(1, 1)
    use('茶阀', 1)
    tick(s, 0.75)
    use('茶阀', 1)
    use(1, 1)
    for (let i = 0; i < 6; i++) {
      tick(s, 0.1)
      act(s, '分茶2', 1, 0.1)
    }
    use(2)
    assert.equal(c.tea, 60)
    assert.equal(c.pearls, 2)
    assert.ok(volume(c) + 15 <= 500)
    if (layered) assert.ok(stratified(c))
    use('封杯')
    if (!layered)
      for (let i = 0; i < 4; i++) {
        tick(s, 0.25)
        use('摇匀')
      }
    use('出餐')
    assert.equal(s.served, 1)
    assert.equal(s.ledger.flows.售茶, price)
  })
