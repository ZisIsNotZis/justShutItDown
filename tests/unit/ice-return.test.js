import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { trackPlaces } from '../../src/occupancy.js'
import { closingGuide } from '../../src/closing-guide.js'
import { iceHint } from '../../src/ice.js'
import { cup } from '../../src/prep.js'

function returned(s = fresh()) {
  s.ice.bin = 0
  act(s, '四份冰', 0)
  tick(s, 10)
  act(s, '制冰机', 0)
  assert.equal(s.ice.reserve, 24)
  assert.deepEqual(s.ice.reserveAges, [10, 10, 10, 10])
  return s
}
test('退冰槽单独洗消，未用完的退冰不带到次日，分段读档不重扣', () => {
  let s = returned()
  assert.match(act(s, '打烊', 0), /退冰槽/)
  assert.equal(closingGuide(s)[0], '洗退冰槽')
  s.hands[0] = cup()
  assert.match(act(s, '洗退冰槽', 0), /空手/)
  act(s, '制冰机', 0)
  assert.equal(s.hands[0].iceAt[0], 0)
  s.hands[0] = null
  assert.match(act(s, '洗退冰槽', 0), /弃退冰 3/)
  assert.equal(s.ice.reserve, 20)
  tick(s, 1.2)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.match(iceHint(s, '洗退冰槽'), /消毒/)
  act(s, '洗退冰槽', 0)
  tick(s, 0.6)
  assert.match(act(s, '打烊', 0), /排水/)
  tick(s, 0.3)
  assert.equal(s.ledger.wasteIce, 3)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  assert.equal(s.history.at(-1).returnWaste, 3)
  act(s, '次日', 0)
  assert.equal(s.ice.reserve, 24)
  assert.equal(s.ice.reserveAges, undefined)
})
test('取完退冰仍须洗槽，洗中可取新冰，不能吞掉要退的桶', () => {
  const s = returned()
  act(s, '四份冰', 0)
  assert.equal(s.ice.reserveAges, undefined)
  assert.match(act(s, '洗退冰槽', 1), /弃退冰 0/)
  assert.match(act(s, '制冰机', 0), /稍后再退/)
  assert.equal(s.hands[0].count, 4)
  s.hands[1] = cup()
  act(s, '制冰机', 1)
  assert.equal(s.hands[1].ice, true)
  assert.equal(s.ice.reserve, 19)
  tick(s, 2)
  act(s, '制冰机', 0)
  assert.equal(s.ice.reserve, 23)
})
test('搭档已取走又退回相同份数，旧洗槽指令不能弃掉新批', () => {
  const s = returned(room())
  Object.assign(s.positions[1], { x: -2.75, z: 1.6 })
  const id = '洗退冰槽'
  const places = trackPlaces()
  const wash = (revision) =>
    places.apply(s, { id, h: 0, revision }, {}, () =>
      command(s, 1, { id, h: 0 }),
    )
  const old = places.snapshot(s)[id]
  act(s, '四份冰', 0)
  act(s, '制冰机', 0)
  assert.match(wash(old), /变/)
  assert.equal(s.ice.reserve, 24)
  assert.match(wash(places.snapshot(s)[id]), /弃退冰 4/)
  assert.equal(s.ledger.wasteIce, 4)
})

test('双人收班二号位负责后场退冰槽，前台冲洗和后场独立倒计时', () => {
  const s = returned(room())
  s.phase = 'service'
  s.book.accepting = false
  s.ice.used = true
  const hint = (seat) =>
    closingGuide(s, null, true, false, false, false, seat)[0]
  assert.equal(hint(1), '洗退冰槽')
  assert.notEqual(hint(0), '洗退冰槽')
  act(s, hint(1), 0)
  tick(s, 0.6)
  assert.equal(hint(1), '撤冰清洗')
  act(s, hint(1), 0)
  tick(s, 1.5)
  assert.equal(s.ice.returnWash, 0)
  assert.ok(s.ice.wash > 0)
  assert.equal(s.ledger.wasteIce, 4)
})
