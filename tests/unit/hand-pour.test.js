import * as T from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { receiveTea, tiltView } from '../../src/decant-view.js'

test('左右手互倒和转身俯仰时，茶流保持竖直，出口和杯沿对齐，落在接杯内', () => {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera()
  scene.add(cam)
  const world = (o, x, y, z) => o.localToWorld(new T.Vector3(x, y, z))
  for (const h of [0, 1]) {
    const from = new T.Group(),
      to = new T.Group(),
      stream = new T.Group()
    cam.add(from, to)
    scene.add(stream)
    const tilt = tiltView(cam, from, h, {}, () => stream)
    for (const pitch of [-1, -0.43, 0, 0.45])
      for (const yaw of [0, 1.4, Math.PI])
        for (const jug of [true, false]) {
          cam.rotation.set(pitch, yaw, 0, 'YXZ')
          cam.position.set(1.8, 1.57, 1.36)
          from.scale.set(...(jug ? [1.28, 1.04, 1.28] : [1, 1, 1]))
          receiveTea(cam, to, 1 - h)
          tilt({ tea: 300, tool: jug ? '分茶壶' : undefined }, '手中', false)
          const rim = world(to, 0, 0.278, 0),
            lip = world(from, h ? -0.088 : 0.088, 0.278, 0)
          const a = world(stream, 0, 0.065, 0),
            b = world(stream, 0, -0.065, 0)
          assert.ok(a.distanceTo(lip) < 1e-7)
          assert.ok(Math.abs(a.y - b.y - 0.13) < 1e-7)
          assert.ok(b.y < rim.y && b.distanceTo(rim) < 0.088)
          tilt({ tea: 200 }, 0, true)
          assert.equal(stream.parent, scene)
          assert.ok(
            world(stream, 0, 0, 0).distanceTo(
              new T.Vector3(-0.36 + (h ? 1 : -1) * 0.025, 1.287, 0.27),
            ) < 1e-7,
          )
        }
  }
})
