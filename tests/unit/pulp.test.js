import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { impactAge, pulpView } from '../../src/pulp-view.js'
import { act, tick, fresh, restore } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import { volume } from '../../src/drinks.js'

test('杯内果肉随捣棒击打、换手和存档流转，隔日不重复播放', () => {
  let s = fresh()
  const g = new T.Group(),
    chunks = Array.from({ length: 4 }, () => new T.Group())
  const show = pulpView(g, chunks)
  const pulp = g.children[0]
  s.hands[1] = { ...cup(), fruit: true, until: 200 }
  show(s, s.hands[1], 0)
  assert.equal(pulp.visible, false)
  act(s, '暴锤', 1)
  assert.equal(s.hands[1].impact.source, 'bench')
  act(s, 2, 1)
  tick(s, 0.5)
  act(s, '捣棒', 0)
  for (let n = 2; n <= 4; n++) {
    act(s, 2, 0)
    tick(s, 0.12)
    s = restore(JSON.parse(JSON.stringify(s)))
    const c = s.slots[2]
    assert.equal(c.impact.source, 'rod')
    assert.equal(volume(c), 100)
    show(s, c, 0)
    assert.equal(pulp.count, n * 8)
    assert.equal(chunks.filter((x) => x.visible).length, 4 - n)
    const mat = new T.Matrix4()
    pulp.getMatrixAt(pulp.count - 1, mat)
    assert.ok(mat.elements[13] > 0.09)
    tick(s, 0.14)
    show(s, c, 0)
    pulp.getMatrixAt(pulp.count - 1, mat)
    assert.ok(mat.elements[13] < 0.05)
  }
  act(s, 2, 1)
  assert.equal(s.hands[1].hits, 4)
  assert.equal(impactAge({ ...s, day: s.day + 1 }, s.hands[1]), Infinity)
  assert.equal(impactAge(s, { fruit: true, hits: 3 }), Infinity)
})

test('四锤最高点的果肉碎粒都处在剔除球内', () => {
  const g = new T.Group(),
    show = pulpView(g, [])
  const mesh = g.children[0]
  assert.equal(mesh.frustumCulled, true)
  mesh.geometry.computeBoundingSphere()
  const matrix = new T.Matrix4()
  for (let hits = 1; hits <= 4; hits++) {
    show(
      { time: 0.12, day: 1 },
      { fruit: true, hits, impact: { at: 0, day: 1 } },
      0.042,
    )
    for (let j = 0; j < mesh.count; j++) {
      mesh.getMatrixAt(j, matrix)
      const b = mesh.geometry.boundingSphere.clone().applyMatrix4(matrix)
      assert.ok(
        mesh.boundingSphere.center.distanceTo(b.center) + b.radius <=
          mesh.boundingSphere.radius,
      )
    }
  }
})

test('新碎粒从当锤瓜块出发，反弹后散落杯内，低帧率直接跨过整段也能落稳', () => {
  const g = new T.Group(),
    show = pulpView(g, []),
    mesh = g.children[0],
    m = new T.Matrix4()
  for (let n = 0; n < 4; n++) {
    const c = { fruit: true, hits: n + 1, impact: { day: 1, at: 0 } }
    const read = (time, index) => {
      show({ time, day: 1 }, c, 0.036)
      mesh.getMatrixAt(n * 8 + index, m)
      return new T.Vector3().setFromMatrixPosition(m)
    }
    const start = read(0, 0)
    assert.equal(Math.sign(start.x), n % 2 ? 1 : -1)
    assert.equal(Math.sign(start.z), n < 2 ? -1 : 1)
    const rest = read(0.3, 0)
    assert.ok(rest.distanceTo(start) > 0.01)
    const radii = []
    for (let frame = 0; frame <= 60; frame++) {
      for (let j = 0; j < 8; j++) {
        const { x, y, z } = read(frame * 0.005, j)
        const r = Math.hypot(x, z)
        assert.ok(r < 0.078 && y > 0.036 && y < 0.27)
        if (frame === 60) radii.push(r)
      }
    }
    assert.ok(Math.max(...radii) - Math.min(...radii) > 0.01)
  }
})
