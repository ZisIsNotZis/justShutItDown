import { guide } from '../../src/guide.js'
import { tapCheck } from '../../src/cup-check.js'
import { cup } from '../../src/prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick } from '../../src/shop.js'
import { shiftWarning } from '../../src/shift-warning.js'

test('换班看出水口和接料杯，定量正常不催关，空放仍提醒', () => {
  const s = fresh()
  s.open = true
  s.slots[1] = { tea: 20 }
  assert.match(shiftWarning(s), /茶阀还开着/)
  s.auto = true
  assert.equal(shiftWarning(s), '')
  s.slots[1].lid = true
  assert.match(shiftWarning(s), /茶阀/)
  s.slots[1] = null
  assert.match(shiftWarning(s), /茶阀/)
  s.open = false
  s.jug = { running: true, dock: { tea: 1100 } }
  assert.equal(shiftWarning(s), '')
  s.auto = false
  assert.match(shiftWarning(s), /大口阀/)
})
test('主桶和备桶分别倒计时，珍珠搅够三下或提篮就不再催', () => {
  const s = fresh()
  s.time = 40
  s.steepedAt = 3
  s.reserve = { steepedAt: 15 }
  s.kitchen.pot = { stage: 'boiling', stirs: 1, end: 45 }
  assert.match(
    shiftWarning(s),
    /珍珠还差2下 5秒.*主桶提篮还剩 3 秒.*备桶提篮还剩 15 秒/,
  )
  s.time = 43
  s.kitchen.pot.stirs = 3
  assert.equal(shiftWarning(s), '备桶提篮还剩 12 秒')
  s.reserve.steepedAt = null
  assert.equal(shiftWarning(s), '')
})

test('定量阀碰上多料杯，接班、跟单、查杯都提前叫停，余量刚好装得下则放行', () => {
  const s = fresh()
  s.auto = true
  s.tea = 1500
  s.teaDate = 100
  const c = (s.slots[1] = {
    ...cup(),
    fruit: true,
    milk: 110,
    label: { id: 1, n: 1, drink: 'melon' },
  })
  act(s, '茶阀', 0)
  tick(s, 1)
  assert.match(shiftWarning(s), /装不下/)
  assert.match(guide(s)[1], /装不下/)
  assert.match(tapCheck(s, '茶阀'), /装不下/)
  c.milk = 100
  assert.equal(shiftWarning(s), '')
  tick(s, 3)
  assert.equal(s.open, false)
  assert.equal(c.tea, 300)
  assert.equal(s.ledger.spilled, 0)
})

test('接班双手有杯，提前寄放一杯，等到壶沿前关下层阀', () => {
  const s = fresh()
  s.tea = 3000
  s.teaDate = 100
  act(s, '大口阀', 0)
  act(s, '大口阀', 0)
  s.hands = [cup(), cup()]
  tick(s, 4)
  const [pad, tip] = guide(s)
  assert.match(tip, /先放杯/)
  act(s, pad, 0)
  tick(s, 1.9)
  assert.match(shiftWarning(s), /快关下层阀/)
  assert.match(guide(s)[1], /左键现在关大口阀/)
  act(s, '大口阀', 0)
  assert.equal(shiftWarning(s), '')
  tick(s, 1)
  assert.equal(s.jug.dock.tea, 1475)
  assert.equal(s.ledger.spilled, 0)
})
