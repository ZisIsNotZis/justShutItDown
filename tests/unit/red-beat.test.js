import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick } from '../../src/shop.js'
import { visitorAt } from '../../src/visitors.js'
import { studio } from '../../tools/sim/simulate-studio.mjs'
import { serveRed, tomorrow } from '../../tools/red-regular.mjs'
import { cardText } from '../../src/handbook.js'
import { menu, errorFor, flatFoam, shakeStroke } from '../../src/drinks.js'
import { cup } from '../../src/prep.js'

test('未挂牌的老班次不会凭空收到红壶冰摇单，挂牌后两种口味均有客流', () => {
  const s = fresh()
  delete s.book.off.blackFoam
  delete s.book.off.blackCloud
  assert.equal(visitorAt(s, 7).drink, 'latte')
  act(s, '下架melon', 0)
  assert.equal(visitorAt(s, 1).drink, 'foam')
  act(s, '上架blackFoam', 0)
  act(s, '上架blackCloud', 0)
  assert.equal(visitorAt(s, 1).drink, 'blackFoam')
  assert.equal(visitorAt(s, 7).drink, 'blackCloud')
})

for (const [drink, beats] of [
  ['blackFoam', 4],
  ['blackCloud', 8],
]) {
  test(drink + ' 红壶、奶量、拍数与复摇', () => {
    const r = menu[drink]
    const label = { drink, sugar: 1, ice: true }
    const c = Object.assign(cup(), {
      label,
      tea: r.tea,
      milk: r.milk || 0,
      sugar: 1,
      ice: true,
      lid: true,
      black: true,
    })
    assert.match(cardText(drink)[2].join(''), r.milk ? /130 ml 奶/ : /不加奶/)
    for (let i = 1; i <= beats; i++) {
      assert.equal(errorFor(c, label, i), flatFoam)
      shakeStroke(c, i)
    }
    assert.equal(errorFor(c, label, beats), '')
    assert.ok(errorFor({ ...c, black: false }, label, beats))
    assert.equal(errorFor(c, label, beats + 30), flatFoam)
    for (let i = 1; i <= 4; i++) shakeStroke(c, beats + 30 + i)
    assert.equal(errorFor(c, label, beats + 34), '')
  })
}

test('街坊回购五天，排练到打击乐小课，按袋印签每升四杯，次日没有白送的预订', () => {
  let s = fresh()
  s.book.locals = 1
  for (const id of ['下架melon', '下架foam', '上架blackFoam', '上架blackCloud'])
    act(s, id, 0)
  for (const n of [1, 1, 2, 4, 8]) {
    if (n === 8) {
      for (const delay of [0.2, 0.35, 0.55, 0.85]) {
        const walk = structuredClone(s)
        const run = studio(walk, 0.35, delay)
        assert.equal(run.served, 8)
        assert.equal(walk.ledger.errors, 0)
        assert.equal(walk.ledger.flows.售茶, 7600)
        assert.equal(walk.ledger.flows.红茶滤包, -400)
        assert.ok(run.log.some(([, id]) => id === '四份冰'))
        if (delay <= 0.35) assert.equal(walk.ledger.flows.打包袋, -50)
      }
    }
    act(s, '接单开关', 0)
    if (n < 4) for (let i = 0; i < 150 && !s.book.queue.length; i++) tick(s, 1)
    act(s, '接单开关', 0)
    const [o] = s.book.queue
    assert.equal(o.qty, n)
    assert.equal(o.guest, '一中小周')
    if (n >= 4) {
      assert.equal(o.event, n === 4 ? '鼓手排练' : '打击乐小课')
      assert.match(o.note, /刚好一壶/)
      assert.deepEqual(
        o.items.map((l) => menu[l.drink].tea),
        Array(n / 4)
          .fill([300, 300, 200, 200])
          .flat(),
      )
    }
    serveRed(s, n)
    assert.equal(s.ledger.flows.售茶, n * (n < 4 ? 700 : 950))
    assert.equal(s.ledger.flows.红茶滤包, n === 8 ? -400 : -200)
    assert.equal(s.ledger.errors, 0)
    s = tomorrow(s)
  }
  act(s, '接单开关', 0)
  assert.equal(s.book.queue.length, 0)
})
