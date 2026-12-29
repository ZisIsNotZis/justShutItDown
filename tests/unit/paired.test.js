import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { command, room } from '../../src/coop.js'
import { trackPlaces } from '../../src/occupancy.js'
import { pairStart, pairAt } from '../../src/paired.js'
import { transfer } from '../../src/transfer.js'
import { transfers } from '../../src/transfer-view.js'
function row() {
  const s = fresh()
  s.slots[3] = { ...cup(), tea: 303, until: 200 }
  s.slots[4] = { ...cup(), tea: 304, until: 150 }
  return s
}
test('双杯只取同一排，优先右邻，靠边或右邻为空时向左找，拒绝隔空伸手', () => {
  const s = row()
  const p = { x: -1.8, z: 1.54 }
  assert.equal(pairAt(s, 4, p).left, 3)
  s.slots[5] = cup()
  assert.equal(pairAt(s, 4, p).left, 4)
  assert.equal(pairAt(s, 3, { x: 0, z: 1.54 }), undefined)
  for (const k of [0, 1, 2, 7, 12, 14, 16, 18, 20, 22, 23, '04', '4a'])
    assert.equal(pairStart('双取' + k), null)
  const world = room(s)
  world.positions[0] = { x: 0.28, z: 0.86 }
  assert.match(command(world, 0, { id: '双取3', h: 0 }), /太远/)
  assert.deepEqual(world.hands, [null, null])
})
test('双杯提走保留日期，原位折返两手同时转向，下放后另一手可接走', () => {
  const s = row(),
    travel = transfers()
  function play(id, h = 0) {
    const old = s.hands[h]
    act(s, id, h)
    travel.start(transfer(id, h, old, s.hands[h]))
  }
  play('双取3')
  const step = (dt) => travel.advance(s, dt, [])
  const halfway = step(0.075).map((m) => m.t)
  assert.equal(halfway[0], halfway[1])
  play('双放3')
  assert.deepEqual(
    step(0).map((m) => m.t),
    halfway,
  )
  play(4, 0)
  assert.equal(step(0.01)[1], null)
  assert.equal(s.hands[0].tea, 304)
  assert.equal(s.slots[3].tea, 303)
  assert.equal(restore(structuredClone(s)).hands[0].until, 150)
})
test('锤头或夹具占一边，两杯都留原处。双放同时启动机摇，完成后可双取', () => {
  const s = row()
  s.press = { stage: 'strike', index: 4 }
  assert.match(act(s, '双取3', 0), /松开/)
  assert.equal(s.slots[3].tea, 303)
  delete s.press
  s.money = 80
  act(s, '摇茶机', 0)
  act(s, '双取3', 0)
  for (const c of s.hands) Object.assign(c, { tea: 220, milk: 130, lid: true })
  act(s, '双放11', 0)
  assert.deepEqual(Object.keys(s.shaker.jobs), ['11', '12'])
  tick(s, 0.83)
  assert.match(act(s, '双取11', 0), /松开/)
  tick(s, 0.25)
  act(s, '双取11', 0)
  assert.deepEqual(
    s.hands.map((c) => c.shakes),
    [4, 4],
  )
})
test('一手脏只污染对应敞口杯，双取不绕过卫生账，工具占手时不执行', () => {
  const s = row()
  s.ledger.street = { touches: 0 }
  s.hands[1] = { tool: '杯盖', count: 1 }
  act(s, '双取3', 0)
  assert.equal(s.slots[3].tea, 303)
  s.hands[1] = null
  s.clean.hands[1] = true
  assert.match(act(s, '双取3', 0), /标红/)
  assert.equal(s.hands[1].tainted, true)
  assert.ok(!s.hands[0].tainted)
  assert.equal(s.ledger.street.touches, 1)
})
test('任一杯被搭档换成同款，迟到的双取不能拿走新杯或旁杯', () => {
  for (const changed of [3, 4]) {
    const s = room(row()),
      places = trackPlaces()
    s.positions[1].x = -1.85
    const revisions = places.snapshot(s)
    const data = {
      id: '双取3',
      h: 0,
      revision: revisions[3],
      rightRevision: revisions[4],
    }
    s.slots[changed] = { ...s.slots[changed] }
    assert.match(
      places.apply(s, data, {}, () => command(s, 1, data)),
      /两杯都没动/,
    )
    assert.deepEqual(s.partner.hands, [null, null])
    assert.equal(s.slots[3].tea + s.slots[4].tea, 607)
  }
})

test('交叉伸手只错开动画，折返或补位不会留下第二只杯影', () => {
  const s = row(),
    travel = transfers()
  function play(id, h) {
    const old = s.hands[h]
    act(s, id, h)
    travel.start(transfer(id, h, old, s.hands[h]))
  }
  play(4, 0)
  play(3, 1)
  assert.deepEqual(
    s.hands.map((c) => c.tea),
    [304, 303],
  )
  const moves = travel.advance(s, 0.05, [])
  assert.ok(moves[0].t > 0)
  assert.equal(moves[1].t, 0)
  play(3, 1)
  assert.equal(travel.advance(s, 0, [])[1], null)
  assert.equal(s.slots[3].tea, 303)
  s.slots[4] = cup()
  assert.equal(travel.advance(s, 0.01, [])[0], null)
})
test('等待双抽回包只预览双放，不拿旧杯、不占手、不绕过设备夹具', () => {
  const s = row(),
    p = { x: -1.5, z: 1.54 }
  assert.equal(pairAt(s, 4, p, true), undefined)
  assert.equal(pairAt(s, 5, p, true).id, '双放5')
  assert.deepEqual(s.hands, [null, null])
  s.press = { stage: 'strike', index: 6 }
  assert.equal(pairAt(s, 5, p, true), undefined)
  assert.equal(pairAt(s, 5, p), undefined)
})

import { pourPairAt, sameReceiver } from '../../src/paired.js'
test('双分茶避开跨排、脏杯和越距，锁住接杯身份', () => {
  const s = fresh(),
    p = { x: 0.76, z: 1.54 }
  s.hands = [120, 220].map((tea) => ({ ...cup(), tea, until: 180 }))
  for (const i of [7, 8, 9]) s.slots[i] = cup()
  assert.equal(pourPairAt(s, 7, { x: 0, z: 1 }), undefined)
  assert.equal(pourPairAt(s, 8, { x: -1.2, z: 1 }), undefined)
  const pair = pourPairAt(s, 9, p)
  assert.equal(pair.left, 8)
  s.slots[8] = cup()
  assert.equal(sameReceiver(s, pair, 0), false)
  assert.equal(sameReceiver(s, pair, 1), true)
  s.revisions = { 8: 4, 9: 2 }
  const online = pourPairAt(s, 8, p)
  assert.ok(sameReceiver(structuredClone(s), online, 0))
  s.revisions[8]++
  assert.equal(sameReceiver(s, online, 0), false)
  s.slots[9].tainted = true
  assert.equal(pourPairAt(s, 8, p), undefined)
})

test('搭档临时寄放一杯后不能把台压下，挪走后迟到的双放也不能穿过设备', () => {
  const s = room()
  s.positions[0] = { x: 1.7, z: 1.64 }
  s.positions[1] = { x: 2.48, z: 1.54 }
  const move = (id) => command(s, 0, { id, h: 0, move: true })
  const use = (id, h = 0) => command(s, 1, { id, h })
  s.partner.hands = [cup(), cup()]
  move('封杯')
  use(21)
  assert.match(move('后台'), /先移走/)
  use(21)
  move('后台')
  assert.equal(s.layout.封杯, '后台')
  assert.match(use('双放21'), /设备/)
  assert.ok(s.partner.hands.every(Boolean))
  assert.ok(!s.slots[21] && !s.slots[22])
  use('双放19')
  assert.ok(s.slots[19] && s.slots[20])
  s.positions[1].x = -2
  assert.match(use('双取19'), /太远/)
})
