import { earnLemon } from '../../tools/sim/simulate-lemon.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, restore, tick } from '../../src/shop.js'
import { prepDemand } from '../../src/prep-screen.js'
import { melonHits, strikeTone, strikesLeft } from '../../src/lemon.js'
import { canTopUp, ingredientError, volume, foamBase } from '../../src/drinks.js'
import { scanLabel } from '../../src/valve-sensor.js'
import { readyToPound } from '../../src/pound-pass.js'
import { guide } from '../../src/guide.js'
function order() {
  const s = fresh()
  assert.ok(s.book.off.melonLemon)
  s.book.locals = 2
  for (const id of ['下架melon', '上架melonLemon', '接单开关']) act(s, id, 0)
  tick(s, 27)
  act(s, '接单开关', 0)
  assert.equal(s.book.queue[0].drink, 'melonLemon')
  return s
}
function start() {
  const s = order()
  s.melon = 1
  s.fruitDates = [85]
  for (const id of ['取杯', '标签机']) act(s, id, 0)
  return s
}
const citrus = ['柠檬片', '加冰', '暴锤', '暴锤', '捶皮', '捶皮']
const melon = ['加瓜', ...Array(4).fill('暴锤')]
for (const first of [melon, citrus])
  test(
    (first === melon ? '先瓜' : '先柠檬') +
      '，换料后锤声重新起调，读档仍按两种果料分别验收',
    () => {
      let s = start()
      for (const id of first) act(s, id, 0)
      s = restore(JSON.parse(JSON.stringify(s)))
      const c = s.hands[0]
      const tones = []
      for (const id of first === melon ? citrus : melon) {
        act(s, id, 0)
        if (id === '暴锤' || id === '捶皮') tones.push(strikeTone(c))
        if (id === '加瓜') {
          assert.equal(melonHits(c), 0)
          assert.match(scanLabel(s, c), /捣好/)
          const whole = { ...c, tea: 200, sugar: 1 }
          assert.match(ingredientError(whole, c.label), /嚼/)
          assert.ok(!foamBase(whole))
          assert.ok(canTopUp(whole, c.label))
        }
      }
      assert.deepEqual(tones, [1, 2, 3, 4])
      assert.equal(c.until, 85)
      assert.equal(scanLabel(s, c), '')
      assert.deepEqual([c.juice, c.zest, melonHits(c)], [2, 2, 4])
      Object.assign(c, { tea: 200, sugar: 1 })
      assert.equal(volume(c), 425)
      assert.ok(!ingredientError(c, c.label))
      assert.ok(foamBase(c))
    },
  )
test('台面双果杯可以一遍连捣六下，沿壁另两下，打完跳过', () => {
  const s = start()
  for (const id of ['加瓜', '柠檬片', '加冰', 3, '捣棒']) act(s, id, 0)
  const c = s.slots[3]
  for (const [edge, n] of [
    [false, 6],
    [true, 2],
  ]) {
    act(s, edge ? '捣棒沿壁' : '捣棒中心', 0)
    for (let i = n; i > 0; i--) {
      assert.equal(strikesLeft(c, edge), i)
      assert.ok(readyToPound(s, 3, 0))
      act(s, 3, 0)
    }
    assert.ok(!readyToPound(s, 3, 0))
  }
  assert.equal(c.hits, 8)
})
test('备料核两种水果，跟单完成一杯，按原料和售价记账', () => {
  const s = order()
  assert.deepEqual(prepDemand(s), {
    cups: 1,
    tea: 200,
    milk: 0,
    pearls: 0,
    fruit: 1,
    lemon: 1,
    sugar: 1,
    ice: 1,
  })
  for (let i = 0; i < 650 && !s.served; i++) {
    const [id, l] = guide(s)
    if (!/等绿灯|等三格|浸泡中|盯住|冲洗中|等奶糖出料/.test(l))
      act(s, id ?? '摇匀', /右键|按住 E/.test(l) ? 1 : 0)
    tick(s, 0.2)
  }
  assert.equal(s.ledger.flows.售茶, 1000)
  assert.equal(s.ledger.flows.柠檬片, -120)
  assert.equal(s.melon, 4)
})

test('四班复购，收工余瓜只算一次，次日三科订单同时备两种果料', () => {
  const s = earnLemon(5, 1, 'melonLemon')
  const days = s.history.slice().reverse()
  assert.deepEqual(
    days.map((d) => d.cups),
    [1, 1, 2, 4],
  )
  assert.deepEqual(
    days.map((d) => d.closingFruit),
    [4, 4, 3, 1],
  )
  assert.ok(days.every((d) => d.wasteFruit === d.closingFruit))
  assert.match(days[1].quote, /昨晚剩 4 份瓜，今晚剩 4 份/)
  assert.match(days[2].quote, /比昨天少扔了 1 份瓜/)
  assert.equal(days[3].won, true)
  const need = prepDemand(s)
  assert.deepEqual(
    [need.cups, need.fruit, need.lemon, need.tea],
    [12, 4, 4, 2560],
  )
})
test('只放了柠檬片的杯也会隔夜作废，收工余瓜不含白天清掉的过期瓜', () => {
  const s = fresh()
  s.melon = 3
  s.fruitDates = [0, 150, 160]
  act(s, '加瓜', 0)
  for (const id of ['取杯', '柠檬片', 2, '打烊']) act(s, id, 0)
  assert.equal(s.phase, 'closed')
  assert.equal(s.history[0].closingFruit, 2)
  assert.equal(s.history[0].wasteFruit, 3)
  act(s, '次日', 0)
  assert.ok(s.slots[2].stale)
})
