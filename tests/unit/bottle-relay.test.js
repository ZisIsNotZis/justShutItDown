import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick } from '../../src/shop.js'
import { asSeat, room, command } from '../../src/coop.js'
import { bottleIntent } from '../../src/syrup.js'
import { handoffs } from '../../src/handoff.js'
import { takeShift, reliefHint } from '../../src/relief.js'

function supply() {
  const s = room()
  Object.assign(s.syrup, { left: 0, full: 1, empty: 4 })
  s.positions[0].yaw = -Math.PI / 2
  s.positions[1].yaw = Math.PI / 2
  act(s, '加急换糖', 0)
  return s
}
function input(s, seat, id, h = 0) {
  return asSeat(s, seat, () => ({
    id,
    h,
    bottleAction: bottleIntent(s, id, h),
  }))
}
test('同屏两人抢最后一瓶，迟到的取整瓶不会变取白瓶或归架', () => {
  const s = supply()
  const a = input(s, 0, '糖瓶架'),
    b = input(s, 1, '糖瓶架')
  command(s, 0, a)
  for (const [seat, c] of [
    [0, a],
    [1, b],
  ])
    assert.match(command(s, seat, c), /糖瓶有变/)
  assert.equal(s.hands[0].count, 20)
  assert.equal(s.partner.hands[0], null)
  assert.equal(s.syrup.empty, 4)
})
test('两个工位各取一对，配送前不扣，恢复后交接架只收四瓶', () => {
  let s = supply()
  for (const seat of [0, 1]) command(s, seat, input(s, seat, '双取白瓶'))
  assert.equal(s.syrup.empty, 0)
  act(s, '双瓶换糖', 0)
  assert.equal(s.syrup.delivery.left, 4)
  tick(s, 30)
  s = room(JSON.parse(JSON.stringify(s)))
  for (const seat of [1, 0]) {
    const c = input(s, seat, '双瓶换糖')
    command(s, seat, c)
    assert.match(command(s, seat, c), /糖瓶有变/)
    command(s, seat, input(s, seat, '双瓶归架'))
  }
  assert.deepEqual(s.syrup, { left: 0, full: 5, empty: 0 })
  assert.equal(s.ledger.flows.糖浆加急运费, -100)
})
test('搭档接空瓶后离线，接班继续换货，红瓶不可递也不可换', () => {
  const s = supply()
  tick(s, 30)
  const p = handoffs(s, () => true)
  act(s, '双取白瓶', 0)
  for (const h of [0, 1]) {
    p.use(0, h)
    assert.match(p.use(1, 1 - h, p.view(1).seq), /白色空糖瓶/)
  }
  s.positions[0].x = 0.1
  assert.match(reliefHint(s, 0), /白色空糖瓶/)
  assert.equal(takeShift(s, 0), undefined)
  act(s, '双瓶换糖', 0)
  assert.equal(s.syrup.delivery.left, 2)
  s.syrup.opened = s.day - 4
  s.syrup.left = 3
  act(s, '糖泵', 0)
  assert.match(p.use(0, 0), /红瓶/)
  act(s, '双瓶换糖', 0)
  assert.equal(s.syrup.delivery.left, 2)
  act(s, '双瓶归架', 0)
  assert.equal(s.ledger.flows.过期糖浆, -30)
  assert.equal(s.syrup.full + s.syrup.empty, 5)
})

test('叫车前空瓶数已变不付运费，双手有污渍不拿半对，余单只够一瓶可改单手', () => {
  const s = room()
  Object.assign(s.syrup, { left: 0, full: 1, empty: 4 })
  const invite = input(s, 0, '加急换糖')
  command(s, 1, input(s, 1, '糖瓶架'))
  command(s, 1, input(s, 1, '糖泵'))
  command(s, 1, input(s, 1, '糖瓶架'))
  assert.match(command(s, 0, invite), /糖瓶有变/)
  assert.equal(s.ledger.flows.糖浆加急运费, undefined)
  command(s, 0, input(s, 0, '加急换糖'))
  tick(s, 30)
  s.clean.hands[1] = true
  assert.match(act(s, '双取白瓶', 0), /洗净/)
  assert.equal(s.syrup.empty, 5)
  s.clean.hands[1] = false
  for (let i = 0; i < 2; i++)
    for (const id of ['双取白瓶', '双瓶换糖', '双瓶归架']) act(s, id, 0)
  assert.match(act(s, '双取白瓶', 0), /一瓶/)
  assert.equal(s.syrup.empty, 1)
  for (const id of ['白糖瓶', '糖浆交接', '糖瓶架']) act(s, id, 1)
  assert.equal(s.syrup.full, 5)
  assert.equal(s.syrup.delivery, undefined)
  assert.equal(s.ledger.flows.糖浆加急运费, -100)
})
