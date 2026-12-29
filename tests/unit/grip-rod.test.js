import assert from 'node:assert/strict'
import test from 'node:test'
import { act, fresh, restore, tick } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { room, command } from '../../src/coop.js'

function pair(h, fruit = { fruit: true }) {
  const s = fresh()
  s.hands[h] = { ...cup(), ...fruit }
  act(s, '捣棒', 1 - h)
  return s
}

for (const h of [0, 1])
  test('持杯连捣，读档不重置间隔和残留 ' + h, () => {
    let s = pair(h)
    const bench = s.clean.bench
    for (let i = 1; i <= 4; i++) {
      act(s, '手中捣果', h)
      s = restore(JSON.parse(JSON.stringify(s)))
      act(s, '手中捣果', h)
      assert.equal(s.hands[h].hits, i)
      tick(s, 0.24)
    }
    act(s, '手中捣果', h)
    assert.equal(s.hands[h].hits, 4)
    assert.equal(s.clean.bench, bench)
    assert.ok(s.clean.rod)
    assert.equal(s.ledger.handHits, 4)
  })

test('两席独立，持棒手切换后旧指令不能锤错位置', () => {
  const s = room(pair(1, { lemon: true, ice: true }))
  s.partner.hands[1] = { ...cup(), fruit: true }
  const play = (id, h = 1, seat = 0) => command(s, seat, { id, h })
  assert.match(play('手中捣果', 1, 1), /拿棒/)
  for (const id of ['手中捣果', '手中捶皮']) {
    if (id === '手中捶皮') {
      play('捣棒沿壁', 0)
      assert.match(play('手中捣果'), /落点已变/)
    }
    for (let i = 0; i < 3; i++) {
      play(id)
      tick(s, 0.25)
    }
  }
  assert.equal(s.hands[1].juice, 2)
  assert.equal(s.hands[1].zest, 2)
  assert.equal(s.partner.hands[1].hits, 0)
})

test('手中捣制拒绝污染、过期、满杯和封杯，不在远处留下溅渍', () => {
  for (const change of [
    (s) => (s.clean.hands[1] = true),
    (s) => (s.hands[0].until = -1),
    (s) => (s.hands[0].tea = 380),
    (s) => (s.hands[0].lid = true),
    (s) => Object.assign(s.clean, { rod: true, rodUntil: 0 }),
  ]) {
    const s = pair(0)
    change(s)
    const before = structuredClone(s.hands)
    act(s, '手中捣果', 0)
    assert.deepEqual(s.hands, before)
  }
})
