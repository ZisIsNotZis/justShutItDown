import test from 'node:test'
import assert from 'node:assert/strict'
import { bagWalk } from '../../tools/crossing-bags.mjs'
import { doubleMorning } from '../../tools/sim/simulate-pearl-batch.mjs'
import { act, tick } from '../../src/shop.js'
import { room } from '../../src/coop.js'
import { staffAlert } from '../../src/staff.js'
import { staffSpace } from '../../src/staff-space.js'
for (const second of [false, true]) {
  test(
    (second ? '双席' : '单席') + '在袋架与后场来回横移，员工侧身取袋不穿过玩家',
    () => {
      for (const period of [0, 0.6, 0.9, 1.5, 2.4, 4])
        for (let i = 0; i < (period ? 8 : 1); i++) {
          const { s, contact, restarts } = bagWalk(
            second,
            period,
            (i * Math.PI) / 4,
          )
          const details = JSON.stringify({
            second,
            period,
            i,
            task: s.staff.task,
          })
          assert.equal(contact, 0, details)
          assert.equal(restarts, 0, details)
          assert.equal(s.bays.甲位?.forOrder, 1, details)
          assert.equal(s.ledger.flows.隔层冰袋, -50, details)
          assert.equal(s.ice.reserve, 22, details)
        }
    },
  )
}
test('两席横断过道时不隔人装冰，让路后到位即保护手臂，刷新后只扣一次', () => {
  let s = room(doubleMorning())
  for (const id of ['请店员', '店员冰袋', '接单开关', '接单开关']) act(s, id, 1)
  s.positions = [
    { x: 0, z: 1.22, yaw: 0 },
    { x: 0, z: 2.15, yaw: Math.PI },
  ]
  tick(s, 12, s.positions, true)
  assert.match(staffAlert(s), /留条路到制冰机/)
  assert.equal(s.ice.reserve, 24)
  assert.equal(s.staff.hands[0].tool, '打包袋')
  assert.ok(!s.ledger.flows.隔层冰袋)
  s.positions[1].x = -2.64
  for (let i = 0; i < 110 && !s.staff.atSupply; i++)
    tick(s, 0.1, s.positions, true)
  assert.equal(s.staff.target, '制冰机')
  assert.equal(s.staff.atSupply, true)
  assert.equal(s.staff.progress, 0)
  const lane = staffSpace(s).find((p) => p.armLane)
  assert.ok(lane)
  s = room(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(
    staffSpace(s).find((p) => p.armLane),
    lane,
  )
  tick(s, 11, s.positions, true)
  assert.equal(s.bays.甲位?.forOrder, 1)
  assert.equal(s.ledger.flows.隔层冰袋, -50)
  assert.equal(s.ledger.flows.打包袋, -25)
})
