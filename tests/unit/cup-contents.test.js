import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cupContents, strokeLift } from '../../src/cup-contents.js'
import { cup } from '../../src/prep.js'

function model(hand) {
  const g = new T.Group()
  function part(x, y, z, ...args) {
    const m = new T.Mesh(
      new T.CylinderGeometry(0.088, 0.088, 0.03, 12),
      new T.MeshStandardMaterial(),
    )
    m.position.set(x, y, z)
    args.at(-1).add(m)
    return m
  }
  const view = cupContents(g, hand, part, part)
  return (c, time, job) => {
    const { base, depth } = view.fill({ day: 1, time }, c, job)
    view.fluid(c, base, depth, 0.02, time)
    return {
      base,
      depth,
      rim: view.rim.material.color.getHex(),
      pearls: view.pearls.count,
      bands: [view.liquid, view.blend, view.milkLayer, view.head].map((m) =>
        m.visible ? [m.position.y, m.scale.y, m.material.color.getHex()] : null,
      ),
    }
  }
}
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-7, x + ' vs ' + y)
test('手持与旁观使用同一分层和融冰状态，摇到一半三层相接，下一杯不带旧物料', () => {
  const hand = model(true),
    peer = model(false)
  const c = {
    ...cup(),
    tea: 220,
    milk: 130,
    sugar: 2,
    ice: true,
    iceAt: [0],
    topTea: 220,
    until: 80,
  }
  const sample = (c, t) => {
    const orig = structuredClone(c)
    const a = hand(c, t),
      b = peer(c, t)
    assert.deepEqual(a, b)
    assert.deepEqual(c, orig)
    return a
  }
  const before = sample(c, 0)
  near(before.depth, 0.148)
  assert.equal(before.bands[1], null)
  near(before.bands[2][1], 0.06)
  near(sample(c, 60).depth, 0.16)
  Object.assign(c, { topTea: 0, milkBelow: true, shakes: 2, shakenAt: 61 })
  const { bands, depth } = sample(c, 62)
  near(bands[1][1], depth / 2)
  near(bands[2][1], 0.03)
  near(bands[1][0] + bands[1][1] / 2, bands[0][0] - bands[0][1] / 2)
  near(strokeLift(c, 61.055), 0.057)
  c.shakes = 4
  const mixed = sample(c, 80)
  assert.equal(mixed.rim, 0xb71918)
  assert.equal(mixed.bands[0], null)
  assert.equal(mixed.bands[2], null)
  assert.deepEqual(sample(cup(), 80), {
    base: 0,
    depth: 0,
    rim: 0xfff0cf,
    pearls: 0,
    bands: [null, null, null, null],
  })
})
test('员工出料显示已流入部分，珍珠垫底，泡沫和冰沙随时间消散', () => {
  const peer = model(false)
  const c = { ...cup(), tea: 180, pearls: 2, milk: 130 }
  const mid = peer(c, 0, { field: 'milk', amount: 65 })
  near(mid.base, 2 * 45 * 0.0004)
  near(mid.depth, 0.098)
  assert.equal(mid.pearls, 20)
  const foam = {
    ...cup(),
    tea: 330,
    sugar: 1,
    ice: true,
    iceAt: [0],
    shakes: 4,
    foamUntil: 30,
  }
  const slush = {
    ...cup(),
    tea: 150,
    fruit: true,
    hits: 4,
    ice: 3,
    blended: true,
    slushUntil: 45,
  }
  for (const drink of [foam, slush]) {
    assert.ok(peer(drink, 0).bands[3][1] > peer(drink, 20).bands[3][1])
    assert.equal(peer(drink, 45).bands[3], null)
  }
})
