import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { prepared } from '../../tools/velvet-fixture.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { iceListener, iceSamples, tipFraction } from '../../src/ice-fall.js'
import { liquidView } from '../../src/slosh.js'
import { cup, pads } from '../../src/prep.js'
import { encoder, merge } from '../../src/sync.js'
const cam = { position: { x: 0, z: 1.5 }, rotation: { y: 0 } }
test('冰斗带着六十秒的旧冰翻入左手杯，三次落点，移杯、拒加和读档不重响', () => {
  const s = prepared('slush')
  const hits = []
  const hear = iceListener(s, pads, cam, (...args) => hits.push(args))
  let clock = 0
  const ctx = {
    get currentTime() {
      return clock++
    },
  }
  act(s, '冰斗', 1)
  act(s, '加冰', 1)
  tick(s, 60)
  act(s, '手中加冰', 1)
  hear(ctx)
  assert.equal(hits.length, 3)
  assert.equal(tipFraction(s.hands[0], 0.25, s.time), 1)
  assert.equal(tipFraction(s.hands[0], 0.42, s.time), 0)
  for (const [i, [, seq, pan, , solid, t]] of hits.entries()) {
    assert.equal(seq, i + 1)
    assert.ok(pan < 0)
    assert.ok(Math.abs(solid - 0.5) < 1e-6)
    assert.ok(Math.abs(t - (0.26 + 0.055 * i)) < 1e-6)
  }
  act(s, '手中加冰', 1)
  act(s, 3, 0)
  hear(ctx)
  iceListener(restore(JSON.parse(JSON.stringify(s))), pads, cam, () =>
    assert.fail(),
  )(ctx)
  assert.equal(hits.length, 3)
})
test('冰块从杯沿上方下落，落杯前盖上盖子不穿盖，静置后仍在液面', () => {
  const s = prepared('slush')
  act(s, '加冰', 0)
  const c = s.hands[0]
  const g = new T.Group()
  const draw = liquidView(g, false, null, null, { visible: false }, null)
  const m = new T.Matrix4()
  const y = (t) => {
    draw(c, 0, 0.15, 0.01, s.time + t)
    g.children[0].getMatrixAt(0, m)
    return m.elements[13]
  }
  assert.ok(y(0) > 0.32)
  assert.ok(y(0.1) < y(0.05))
  assert.ok(y(0.21) > y(0.155))
  c.lid = true
  assert.ok(y(0.05) < 0.25)
  assert.equal(y(0.05), y(1))
})
test('同一联机快照左右杯各落一份，更新和重同步不重播', () => {
  const s = prepared('slush')
  act(s, 3, 0)
  s.slots[3] = cup()
  s.slots[10] = cup()
  act(s, '冰斗', 0)
  act(s, '加冰', 0)
  const send = encoder(),
    client = {},
    hits = []
  merge(client, JSON.parse(send(s, 0, false)))
  const hear = iceListener(client, pads, cam, (_, seq, pan) =>
    hits.push([seq, pan]),
  )
  act(s, 3, 0)
  act(s, 10, 0)
  const patch = JSON.parse(send(s, 0, false))
  for (const data of [patch, patch, { s }]) {
    merge(client, data)
    hear({ currentTime: 0 })
  }
  assert.equal(hits.length, 2)
  assert.ok(hits[0][1] < 0 && hits[1][1] > 0)
})
test('九种冰块碰撞波形有短促峰值，尾声衰减', () => {
  for (let i = 0; i < 9; i++) {
    const wave = iceSamples(48000, i)
    const peak = Math.max(...wave.map(Math.abs))
    assert.ok(peak > 0.09 && peak < 0.5)
    assert.ok(Math.max(...wave.slice(-240).map(Math.abs)) < 0.01)
  }
})
