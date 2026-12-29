import { test } from 'node:test'
import assert from 'node:assert/strict'
import { regular, tomorrow } from '../../tools/red-regular.mjs'
import { tailRoute } from '../../tools/sim/simulate-red-tail.mjs'
import { redInterval } from '../../src/red-interval.js'
import { guide } from '../../src/guide.js'
import { act, restore, tick } from '../../src/shop.js'

const morning = tomorrow(regular())
let start
tailRoute(morning, '留尾', 0.35, {
  continuous: true,
  observe(s, id) {
    if (id === '红茶包' && s.redStock.eta > 0) start ??= structuredClone(s)
  },
})
const cue = (s, enabled = true) => guide(s, undefined, undefined, true, enabled)
test('连续跟单等红茶包时提示收旧奶，J 暂缓不花钱，缺三杯只订小盒，读档不重复订', () => {
  const s = structuredClone(start)
  const before = structuredClone(s)
  assert.equal(cue(s)[0], '收奶')
  assert.notEqual(cue(s, false)[0], '收奶')
  assert.deepEqual(s, before)
  act(s, '收奶', 1)
  assert.equal(cue(s)[0], '奶架')
  act(s, '奶架', 1)
  assert.equal(cue(s)[0], '订小奶')
  act(s, '订小奶', 1)
  const next = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(next.ledger.flows.鲜奶进货, -600)
  assert.notEqual(cue(next)[0], '订小奶')
  assert.equal(next.dairy.eta, 24)
})
test('不挤占红壶用水、不抢小禾派工、临提篮不发远行提示，已开锅继续搅', () => {
  const s = structuredClone(start)
  const step = () => redInterval(s, s.book.queue[0], s.hands[0], 1, false, true)
  tick(s, 5)
  assert.equal(step()?.[0], '珍珠锅')
  s.boiler.litres = 2
  assert.equal(step(), undefined)
  s.boiler.litres = 3
  s.prepper = { active: true, potDuty: true, milkDuty: true }
  assert.equal(step(), undefined)
  delete s.prepper
  s.blackPot = { ready: s.time + 5, ml: 1000 }
  assert.equal(step(), undefined)
  s.blackPot.ready = s.time + 12
  assert.equal(step()?.[0], '珍珠锅')
  act(s, '珍珠锅', 1)
  assert.match(cue(s, false)[1], /搅开/)
})
test('同档三种出签和接茶选择，分开核对等待、实收和订奶金额', () => {
  for (const strategy of ['接龙', '留尾', '按款']) {
    const run = (continuous) =>
      tailRoute(morning, strategy, 0.35, { continuous, measure: true })
    const plain = run(false),
      early = run(true)
    assert.equal(early.sold, 9500)
    assert.equal(early.served, 9)
    assert.equal(early.pots, plain.pots)
    assert.equal(early.milkCents, 600)
    assert.ok(plain.seconds > early.seconds)
    assert.ok(Object.keys(plain.waits).some((k) => k.includes('等鲜奶配送')))
    assert.ok(!Object.keys(early.waits).some((k) => k.includes('等鲜奶配送')))
  }
})
