import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { pearlBed } from '../../src/pearl-motion.js'
import { dropView } from '../../src/ladle-view.js'
import { cup, pads } from '../../src/prep.js'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { handPeriod, volume } from '../../src/drinks.js'
function sample(mesh, j) {
  const m = new T.Matrix4()
  mesh.getMatrixAt(j, m)
  return new T.Vector3().setFromMatrixPosition(m)
}
test('勺到杯交界的十颗珠子在倾斜手中杯和前后台杯垫上对齐', () => {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera()
  scene.add(cam)
  cam.position.set(1, 1.6, 1)
  cam.rotation.set(-0.31, 0.38, 0, 'YXZ')
  const part = (...args) => {
    const obj = new T.Group()
    args.at(-1).add(obj)
    return obj
  }
  const draw = dropView(scene, cam, part, part)
  const air = scene.children.find((o) => o.isInstancedMesh)
  for (const pad of [null, 1, 8, pads.length - 1]) {
    const target = new T.Group()
    const s = fresh()
    s.time = 5
    const d = { at: 5, air: true }
    if (pad === null) {
      cam.add(target)
      target.position.set(0.23, -0.31, -0.55)
      d.hand = 1
    } else {
      const [x, z] = pads[pad]
      scene.add(target)
      target.position.set(x, 0.953, z)
      target.rotation.y = z > 2 ? Math.PI : 0
      d.pad = pad
    }
    s.hands[0] = { tool: '珍珠勺', count: 0, drop: d }
    scene.updateMatrixWorld()
    draw(s, null, [null, target], [])
    const { show, pearls } = pearlBed(target)
    show(s, { pearls: 1, pearlCatch: { day: s.day, at: s.time } })
    for (let j = 0; j < 10; j++)
      assert.ok(
        sample(air, j).distanceTo(target.localToWorld(sample(pearls, j))) <
          1e-6,
      )
  }
})
test('双份只让新的一勺下落，读档续落，摇茶抬升再沉底，不改变用量', () => {
  const s = fresh()
  s.kitchen.pot = { stage: 'ready', left: 3, end: 0 }
  s.hands[0] = cup()
  act(s, '珍珠锅', 0)
  tick(s, 0.4)
  act(s, '珍珠锅', 0)
  tick(s, 0.04)
  const t = restore(JSON.parse(JSON.stringify(s)))
  const c = t.hands[0],
    { pearls, show } = pearlBed(new T.Group())
  show(t, c)
  assert.equal(pearls.count, 20)
  const before = sample(pearls, 0)
  const falling = sample(pearls, 10)
  assert.ok(falling.y > 0.12)
  tick(t, 0.3)
  show(t, c)
  assert.deepEqual(sample(pearls, 0), before)
  const rest = sample(pearls, 10)
  assert.ok(rest.y < 0.04)
  assert.equal(volume(c), 90)
  assert.equal(t.kitchen.pot.left, 1)
  c.shakenAt = t.time
  tick(t, handPeriod / 2)
  show(t, c)
  assert.ok(sample(pearls, 10).y > rest.y)
  tick(t, 0.3)
  show(t, c)
  assert.deepEqual(sample(pearls, 10), rest)
  show(t, c, 0.5)
  assert.ok(sample(pearls, 10).y > rest.y)
  assert.equal(volume(c), 90)
})

test('同份量从整颗到压裂再切回整杯，珠子形状跟着杯子刷新', () => {
  const { show, pearls } = pearlBed(new T.Group())
  const matrix = new T.Matrix4()
  for (const burstPearls of [false, true, false]) {
    show({ day: 1, time: 10 }, { pearls: 1, burstPearls })
    assert.equal(pearls.count, 10)
    pearls.getMatrixAt(1, matrix)
    const scale = new T.Vector3().setFromMatrixScale(matrix)
    assert.equal(scale.y < 0.5, burstPearls)
  }
})
