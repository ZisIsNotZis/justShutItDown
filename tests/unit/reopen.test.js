import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { guide } from '../../src/guide.js'
import { missedIce } from '../../tools/missed-lid.mjs'
import { shake } from '../../tools/sim/simulate-foam.mjs'
import { ready } from '../../tools/pearl-velvet.mjs'
import { canTopUp, foamHint, brokenLayers } from '../../src/drinks.js'

test('漏冰保留同一杯茶和原签，揭盖扣一次，读档补冰重摇收六元', () => {
  let s = missedIce()
  const c = s.hands[1],
    tag = c.label
  assert.match(guide(s)[1], /右键揭盖/)
  assert.match(foamHint(c, s.time), /揭盖/)
  assert.match(act(s, '揭盖', 1), /旧盖/)
  assert.equal(c.label, tag)
  assert.equal(c.until, 130)
  assert.equal(c.tea, 330)
  assert.equal(guide(s)[0], '加冰')
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '揭盖', 1)
  assert.equal(s.ledger.replacedLids, 1)
  for (const id of ['加冰', '封杯']) act(s, id, 1)
  for (let i = 0; i < 4; i++) {
    tick(s, 0.24)
    act(s, '摇匀', 1)
  }
  act(s, '出餐', 1)
  assert.equal(s.ledger.flows.杯材, -35)
  assert.equal(s.ledger.flows.售茶, 600)
  assert.equal(s.ledger.wasteTea, 0)
})

test('绵瓜漏珍珠，接回才发现也能补，搅打状态保留', () => {
  const s = ready()
  act(s, '搅拌机', 0)
  tick(s, 5)
  act(s, '搅拌机', 0)
  tick(s, 1)
  act(s, '封杯', 0)
  assert.match(guide(s)[1], /左键揭盖/)
  act(s, '揭盖', 0)
  assert.equal(guide(s)[0], '珍珠锅')
  const until = s.hands[0].until
  act(s, '珍珠锅', 0)
  assert.ok(s.hands[0].until <= until)
  act(s, '封杯', 0)
  act(s, '出餐', 0)
  assert.equal(s.ledger.flows.售茶, 1400)
})

test('错糖不能揭盖修正，重开不复原雪线，不续泡沫或冰沙', () => {
  const s = missedIce(),
    c = s.hands[1]
  c.sugar = 2
  assert.equal(guide(s)[0], '倒掉')
  assert.match(foamHint(c, s.time), /重新做/)
  c.sugar = 1
  s.hands = [c, null]
  act(s, '揭盖', 0)
  act(s, '加冰', 0)
  act(s, '封杯', 0)
  shake(s)
  assert.ok(c.foamUntil > s.time)
  assert.match(act(s, '揭盖', 0), /停稳/)
  tick(s, 0.3)
  act(s, '揭盖', 0)
  assert.equal(c.foamUntil, undefined)
  assert.equal(c.until, 130)
  Object.assign(c, {
    label: { drink: 'pearlSnow', ice: true, sugar: 2 },
    milk: 130,
    tea: 220,
    topTea: 220,
    sugar: 2,
    lid: true,
  })
  assert.equal(canTopUp(c, c.label), false)
  act(s, '摇匀', 0)
  tick(s, 0.3)
  act(s, '揭盖', 0)
  assert.ok(brokenLayers(c))
  c.lid = true
  c.slushUntil = s.time
  assert.match(act(s, '揭盖', 0), /回收/)
})

test('两手清洁且另一手空闲才可开盖，过期和污染不扣费', () => {
  for (const reason of ['占手', '脏左', '脏右', '过期', '污染']) {
    const s = missedIce(),
      c = s.hands[1]
    if (reason === '占手') act(s, '取杯', 0)
    if (reason === '脏左') s.clean.hands[0] = true
    if (reason === '脏右') s.clean.hands[1] = true
    if (reason === '过期') c.until = s.time
    if (reason === '污染') c.tainted = true
    const balance = s.money
    act(s, '揭盖', 1)
    assert.ok(c.lid)
    assert.equal(s.money, balance)
  }
})

test('联机揭盖按实际封杯台校验距离与站位，搭档只改自己手里的杯', () => {
  const s = room()
  s.partner.hands[1] = missedIce().hands[1]
  s.hands[1] = missedIce().hands[1]
  const open = (station) => command(s, 1, { id: '揭盖', station, h: 1 })
  s.positions[1].x = -3
  assert.match(open('右二'), /太远/)
  s.positions[1].x = 1.72
  assert.match(open('后台'), /挪过/)
  assert.match(open('右二'), /旧盖/)
  assert.equal(s.hands[1].lid, true)
  assert.equal(s.partner.hands[1].lid, false)
})
