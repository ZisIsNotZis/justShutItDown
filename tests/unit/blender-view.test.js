import * as T from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { blenderGrip } from '../../src/blender-view.js'
import { prepared } from '../../tools/velvet-fixture.mjs'
import { act, tick } from '../../src/shop.js'
import { blenderFlow } from '../../src/blender.js'
test('倾倒中杯沿始终在缸口，接回时出料嘴对准杯心，转头和两侧手不影响落点', () => {
  for (const h of [0, 1])
    for (const peer of [false, true]) {
      const parent = peer ? new T.Group() : new T.PerspectiveCamera()
      const g = new T.Group()
      parent.add(g)
      const pose = blenderGrip(g, h)
      const s = prepared()
      if (h) s.hands.reverse()
      for (const out of [false, true]) {
        act(s, '搅拌机', h)
        tick(s, 0.26)
        for (let i = 0; i <= 22; i++) {
          const a = (i - 11) / 18
          parent.position.set(2.85 + a, peer ? 0 : 1.57, 1.54 + 0.3 * a)
          parent.rotation.set(peer ? 0 : a * 0.6, Math.PI + a, 0, 'YXZ')
          g.position.set(h ? 0.23 : -0.23, peer ? 1.1 : -0.31, -0.53)
          g.quaternion.identity()
          pose(s, s.hands[h])
          const edge = g.localToWorld(
            new T.Vector3(out ? 0 : h ? -0.088 : 0.088, 0.278, 0),
          )
          const expected = out
            ? new T.Vector3(2.85, 1.205, 2.74)
            : new T.Vector3(2.85, 1.714, 3.137)
          assert.ok(
            edge.distanceTo(expected) < 0.001,
            JSON.stringify({ edge, h, peer, out, i }),
          )
          const flow = blenderFlow(s)
          assert.ok(flow.inCup >= 0 && flow.inJar >= 0)
          tick(s, 0.02)
        }
        tick(s, 3.3)
      }
    }
})
test('顺手挂杯沿缸外回正，离手前杯底落到架心', () => {
  for (const h of [0, 1]) {
    const s = prepared()
    act(s, '接杯架', 1)
    if (h) s.hands.reverse()
    act(s, '接杯架', h)
    const parent = new T.Group()
    parent.position.set(2, 1, 1)
    parent.rotation.y = 2.8
    const g = new T.Group()
    parent.add(g)
    const pose = blenderGrip(g, h)
    tick(s, 0.9399)
    pose(s, s.hands[h])
    assert.ok(
      g
        .getWorldPosition(new T.Vector3())
        .distanceTo(new T.Vector3(2.85, 0.927, 2.74)) < 0.001,
    )
    assert.ok(
      g
        .localToWorld(new T.Vector3(0, 0.278, 0))
        .distanceTo(new T.Vector3(2.85, 1.205, 2.74)) < 0.001,
    )
  }
})
