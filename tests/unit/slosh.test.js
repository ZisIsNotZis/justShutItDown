import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { spring, liquidView } from '../../src/slosh.js'

test('起步滞后，急停前涌，等长匀速段细分不改变回摆', () => {
  const run = (n) => {
    const tick = spring()
    const segment = (u, t) => {
      let x
      for (let i = 0; i < n; i++) x = tick(u, t / n)
      return x
    }
    assert.ok(segment(2.25, 0.1) < -0.2)
    segment(2.25, 0.32)
    const stop = segment(0, 0.1)
    assert.ok(stop > 0.2)
    assert.ok(Math.abs(segment(0, 2)) < 0.001)
    return stop
  }
  assert.ok(Math.abs(run(1) - run(24)) < 1e-10)
})
for (const width of [0, 0.06])
  test('低头急转仍保留分层交界、底面与杯沿余量，混合带 ' + width, () => {
    const g = new T.Group()
    const column = (h, y) => {
      const m = new T.Mesh(new T.CylinderGeometry(0.088, 0.088, h, 32))
      m.position.y = y
      return m
    }
    const tea = column(0.14 - width, 0.17 + width / 2),
      mix = column(width, 0.1 + width / 2),
      milk = column(0.1, 0.05)
    const draw = liquidView(
      g,
      true,
      tea,
      milk,
      Object.assign(column(0.03, 0), { visible: false }),
      {},
      ...(width ? [mix] : []),
    )
    for (let i = 0; i < 20; i++) {
      g.rotation.x = -1
      g.rotation.y = i * 0.2
      g.position.x = i * 0.05
      draw({ ice: true }, 0, 0.24, 0.02)
      const ys = (m) =>
        Array.from(
          { length: 66 },
          (_, j) => m.geometry.attributes.position.getY(j) + m.position.y,
        )
      const a = ys(tea),
        b = ys(milk),
        d = ys(mix)
      for (let j = 0; j < 33; j++) {
        assert.ok(Math.abs(b[j + 33]) < 1e-7)
        if (width) {
          assert.ok(Math.abs(a[j + 33] - d[j]) < 1e-7)
          assert.ok(Math.abs(d[j + 33] - b[j]) < 1e-7)
        } else assert.ok(Math.abs(a[j + 33] - b[j]) < 1e-7)
        assert.ok(a[j] < 0.27 && a[j] > b[j] && b[j] > 0)
        assert.ok(Math.abs(a[j] + a[(j + 16) % 32] - 0.48) < 1e-7)
      }
    }
  })

test('手持液面与台面同尺寸模型分离，三层冰的角点始终在剔除球内', () => {
  const g = new T.Group()
  const template = new T.CylinderGeometry(0.088, 0.084, 0.1, 32)
  const frozen = template.attributes.position.array.slice()
  const meshes = Array.from({ length: 3 }, () => new T.Mesh(template))
  meshes[0].position.y = 0.05
  meshes[1].visible = meshes[2].visible = false
  const show = liquidView(g, true, ...meshes, { visible: false })
  const ice = g.children[0]
  assert.equal(ice.frustumCulled, true)
  assert.equal(new Set([template, ...meshes.map((m) => m.geometry)]).size, 4)
  const matrix = new T.Matrix4()
  ice.geometry.computeBoundingSphere()
  for (const n of [1, 2, 3]) {
    g.position.x += 0.04
    show({ ice: n }, 0.042, 0.1, 0.02)
    assert.equal(ice.count, 3 * n)
    for (let i = 0; i < ice.count; i++) {
      ice.getMatrixAt(i, matrix)
      const b = ice.geometry.boundingSphere.clone().applyMatrix4(matrix)
      assert.ok(
        ice.boundingSphere.center.distanceTo(b.center) + b.radius <=
          ice.boundingSphere.radius,
      )
    }
  }
  assert.deepEqual(template.attributes.position.array, frozen)
  assert.notDeepEqual(meshes[0].geometry.attributes.position.array, frozen)
})
