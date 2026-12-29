import { test } from 'node:test'
import assert from 'node:assert/strict'
import { room, command } from '../../src/coop.js'
import { stationIntents } from '../../tools/sim/simulate-pair-opening.mjs'
import { pearlIntent } from '../../src/pearl-source.js'
import { guide } from '../../src/guide.js'
import { tick, act } from '../../src/shop.js'
import { cup } from '../../src/prep.js'

function finish() {
  const s = room()
  s.phase = 'service'
  s.time = 20
  s.positions = [1.2, 1.7].map((x) => ({ x, z: 2.2, yaw: Math.PI }))
  s.kitchen.pot = { stage: 'coating', end: 12, folds: 1, left: 1, stirs: 3 }
  return s
}
test('两席同时拌最后一下，迟来的右键不能变成拿勺，取完最后一勺也不能误洗锅', () => {
  for (const first of [0, 1]) {
    const s = finish()
    const intents = stationIntents(s, [
      ['珍珠锅', '左键按住拌糖'],
      ['珍珠锅', '右键按住拌糖'],
    ])
    assert.equal(intents[first].id, '珍珠拌糖')
    for (const seat of [first, 1 - first])
      command(s, seat, { h: seat, ...intents[seat] })
    assert.equal(s.kitchen.pot.stage, 'ready')
    assert.equal(s.kitchen.pot.left, 1)
    assert.ok([...s.hands, ...s.partner.hands].every((c) => !c))
    const id = '珍珠锅',
      packet = { id, h: 0, pearlBatch: pearlIntent(s, id) }
    command(s, first, packet)
    assert.match(command(s, 1 - first, packet), /核对/)
    assert.equal(s.kitchen.pot.stage, 'dirty')
  }
})
test('左右手持勺时给实际落珠键，过期或已经落下就提示正确的手送洗', () => {
  for (const h of [0, 1]) {
    const s = finish()
    act(s, '珍珠拌糖', h)
    act(s, '珍珠锅', h)
    const item = {
      ...cup(),
      label: { id: 1, n: 1, drink: 'boba' },
      tea: 220,
      until: 130,
    }
    s.hands[1 - h] = item
    assert.match(guide(s)[1], h ? /按 X/ : /按 Z/)
    item.lid = true
    assert.doesNotMatch(guide(s)[1], /把珍珠落进/)
    item.lid = false
    act(s, '手中落珠', h)
    assert.match(guide(s)[1], /落稳/)
    tick(s, 0.5)
    assert.equal(item.pearls, 1)
    assert.match(guide(s)[1], h ? /右键送洗空勺/ : /左键送洗空勺/)
    s.hands[h] = { tool: '珍珠勺', count: 1, end: -500 }
    assert.equal(guide(s)[0], '清洗站')
    assert.match(guide(s)[1], /残料/)
  }
})
