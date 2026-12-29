import { transfer } from '../../src/transfer.js'
import { transfers } from '../../src/transfer-view.js'
import { fresh, act } from '../../src/shop.js'
import { pads } from '../../src/prep.js'
import { spots } from '../../src/layout.js'
import * as T from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
function fixture() {
  const s = fresh(),
    motion = transfers()
  function use(id, h = 0) {
    const before = s.hands[h]
    const stock = s.cupStock || 0
    act(s, id, h)
    const event = transfer(id, h, before, s.hands[h], s, stock)
    motion.start(event)
    return event
  }
  const step = (dt = 0) => motion.advance(s, dt, [])
  return { s, use, step, motion }
}
test('同手反向从当前位置折回，换手取消旧落杯，空垫和工具不触发', () => {
  const { s, use, step } = fixture()
  assert.equal(use(0), undefined)
  use('取杯')
  step(0.21)
  use(0)
  const t = step(0.07)[0].t
  assert.ok(t > 0 && t < 1)
  use(0)
  assert.equal(step()[0].t, t)
  use(0)
  use(0, 1)
  assert.equal(step()[0], null)
  assert.equal(step()[1].taking, true)
  use('捣棒')
  assert.equal(use(0), undefined)
  assert.equal(s.hands[1].tea, 0)
})
test('接茶、摇茶和交给他人时，原手不再显示台上杯', () => {
  for (const pad of [1, 11, 0]) {
    const { s, use, step } = fixture()
    use('取杯')
    step(0.22)
    use(pad)
    if (pad === 1) {
      s.tea = 500
      s.teaDate = 120
      use('茶阀')
    } else if (pad === 11) s.shaker = { jobs: { 11: { start: 0 } } }
    else s.slots[0] = null
    assert.equal(step(0.01)[0], null)
  }
})
test('杯子从实际取杯架和台面出发，换视角仍保持世界坐标', () => {
  const { s, use, step, motion } = fixture()
  s.layout.取杯 = '后台'
  const cam = new T.PerspectiveCamera()
  cam.position.set(1, 1.57, 1.54)
  cam.rotation.set(-0.35, Math.PI, 0, 'YXZ')
  const model = new T.Group()
  function check([x, z], y) {
    motion.pose(cam, model, step()[0], s)
    assert.ok(
      cam
        .localToWorld(model.position.clone())
        .distanceTo(new T.Vector3(x, y, z)) < 1e-8,
    )
    assert.ok(
      cam.quaternion
        .clone()
        .multiply(model.quaternion)
        .angleTo(new T.Quaternion()) < 1e-7,
    )
  }
  use('取杯')
  check([spots.后台[0], spots.后台[1] + 0.095], 1.235)
  step(0.21)
  use(4)
  step(0.21)
  cam.rotation.y = 0.7
  use(4)
  check(pads[4], 0.953)
})

test('正对取杯牌，两手从前后台取新杯，杯底越过挡板和前排杯口', () => {
  for (const spot of Object.keys(spots))
    for (const h of [0, 1]) {
      const { s, motion, use, step } = fixture()
      s.layout.取杯 = spot
      const [x, z] = spots[spot],
        side = z ? -1 : 1
      const cam = new T.PerspectiveCamera()
      cam.position.set(x, 1.57, 1.54)
      cam.rotation.set(
        -Math.atan2(1.57 - 1.285, Math.abs(1.54 - z) - 0.272),
        z ? Math.PI : 0,
        0,
        'YXZ',
      )
      const model = new T.Group()
      use('取杯', h)
      for (let i = 0; i < 100; i++) {
        model.position.set(h ? 0.23 : -0.23, -0.31, -0.58)
        model.quaternion.identity()
        motion.pose(cam, model, step(0.0019)[h], s)
        const p = cam.localToWorld(model.position.clone())
        const reach = (p.z - z) * side
        if (reach > 0.148 && reach < 0.38)
          assert.ok(p.y > 1.36, spot + ' 挡板 ' + p.y)
        if (!z && reach > 0.38 && reach < 0.625)
          assert.ok(p.y > 1.25, spot + ' 前排 ' + p.y)
      }
    }
})

test('贴近前排转身、抬头和俯视时，左右手的杯保持直立且不相交', () => {
  const { motion, s } = fixture()
  const cam = new T.PerspectiveCamera()
  const pair = [new T.Group(), new T.Group()]
  cam.add(...pair)
  for (const z of [0.85, 1, 1.24, 1.54, 2.59]) {
    cam.position.set(0, 1.57, z)
    for (const pitch of [-1.45, -0.4, 0, 1.4])
      for (let deg = 0; deg < 360; deg += 2) {
        cam.rotation.set(pitch, (deg * Math.PI) / 180, 0, 'YXZ')
        const positions = pair.map((m, h) => {
          m.position.set(h ? 0.23 : -0.23, -0.31, -0.58)
          m.quaternion.identity()
          motion.pose(cam, m, null, s)
          const p = m.getWorldPosition(new T.Vector3())
          const axis = new T.Vector3(0, 1, 0).transformDirection(m.matrixWorld)
          assert.ok(axis.y > 1 - 1e-8)
          assert.ok(p.z >= 0.69 - 1e-8 && p.z <= 2.69 + 1e-8)
          return p
        })
        const distance = positions[0].distanceTo(positions[1])
        assert.ok(distance > 0.21, [z, pitch, deg, distance].join(' '))
      }
  }
})

test('窗口抽杯先提离同袋杯盖，放回同格沿原路折返，搭档提袋随即停画', () => {
  const s = fresh()
  const cup = { label: { id: 1, n: 3 }, lid: true }
  s.bays.乙位 = { tool: '打包袋', cups: [cup], pockets: [2], placed: 0 }
  const motion = transfers()
  const cam = new T.PerspectiveCamera()
  cam.position.set(4, 1.57, 1.54)
  const model = new T.Group()
  act(s, '抽乙位2', 0)
  motion.start(transfer('抽乙位2', 0, null, cup, s))
  const m = motion.advance(s, 0.086, [])[0]
  motion.pose(cam, model, m, s)
  const pos = cam.localToWorld(model.position.clone())
  assert.ok(pos.y > 1.3)
  assert.ok(Math.abs(pos.x - 3.926) < 0.01)
  // Return to the first free pocket in packing order.
  act(s, '乙位', 0)
  const put = transfer('乙位', 0, cup, null, s)
  assert.equal(put.id, '抽乙位0')
  motion.start(put)
  const prior = motion.advance(s, 0.07, [])[0]
  assert.equal(prior.cup, cup)
  act(s, '抽乙位0', 0)
  motion.start(transfer('抽乙位0', 0, null, cup, s))
  assert.equal(motion.advance(s, 0, [])[0].t, prior.t)
  act(s, '乙位', 0)
  motion.start(transfer('乙位', 0, cup, null, s))
  act(s, '乙位', 1)
  assert.equal(motion.advance(s, 0.01, [])[0], null)
})
test('双抽最后一只包内杯和第一只散杯分别从前后两摞拿', () => {
  const { s, use } = fixture()
  s.twinCups = true
  s.cupStock = 1
  s.cupRight = true
  const [left, right] = use('双抽杯')
  assert.equal(left.rackSide, 1)
  assert.equal(right.loose, true)
  assert.equal(s.looseCups.left, 9)
})
test('贴台侧转经过正侧方，左右杯不会从视线一侧跳到另一侧', () => {
  const cam = new T.PerspectiveCamera(),
    g = new T.Group(),
    motion = transfers(),
    s = fresh()
  cam.add(g)
  for (const depth of [0.85, 2.59])
    for (const side of [-1, 1])
      for (const facing of [-1, 1]) {
        cam.position.set(2.25, 1.57, depth)
        let previous
        for (let step = -30; step <= 30; step++) {
          cam.rotation.set(
            -0.3,
            (facing * Math.PI) / 2 + step * 0.001,
            0,
            'YXZ',
          )
          g.position.set(0.23 * side, -0.31, -0.58)
          g.quaternion.identity()
          motion.pose(cam, g, null, s)
          const p = g.getWorldPosition(new T.Vector3())
          if (previous) assert.ok(previous.distanceTo(p) < 0.005)
          previous = p
        }
      }
})

test('两杯在相邻帧对调时沿切线绕开，清场后不沿用旧方位', () => {
  const motion = transfers()
  const cam = new T.PerspectiveCamera()
  const models = [new T.Group(), new T.Group()]
  cam.add(...models)
  const frame = (sign) => {
    models.forEach((m, h) =>
      m.position.set((h ? 1 : -1) * sign * 0.15, 1.1, 1.5),
    )
    motion.separate(cam, models)
    return models[1].position.clone().sub(models[0].position)
  }
  motion.start({ id: 3, h: 0, taking: true })
  const a = frame(1)
  const b = frame(-1)
  // Equal endpoint radii put the closest approach at the midpoint.
  assert.ok(a.clone().lerp(b, 0.5).length() >= 0.21)
  assert.ok(Math.abs(b.z) > 0.1)
  motion.clear()
  motion.start({ id: 4, h: 1, taking: true })
  assert.ok(frame(-1).distanceTo(new T.Vector3(-0.3, 0, 0)) < 1e-8)
})

test('空杯归架途中保留杯体，反手取回沿原路，双手归同列不重叠', () => {
  const { s, use, step } = fixture()
  use('双抽杯')
  step(0.4)
  const before = structuredClone(s.hands)
  use('取杯', 0)
  const left = step(0.06)[0]
  assert.deepEqual(left.cup, before[0])
  assert.equal(s.hands[0], null)
  use('取杯', 0)
  assert.equal(step()[0].t, left.t)
  step(0.3)
  use('取杯', 0)
  use('取杯', 1)
  const both = step(0.1)
  assert.ok(both[0].t < 0.5)
  assert.equal(both[1].t, 1)
  step(0.11)
  assert.equal(step(0.1)[0], null)
  assert.ok(step()[1].t < 0.5)
  assert.deepEqual(step(0.1), [null, null])
  assert.equal(s.cupStock, 2)
})

test('两只废杯各从原手进入回收口，杯底穿过柜门前杯口已对准，拒绝归架不播动画', () => {
  const { s, use, step, motion } = fixture()
  use('双抽杯')
  step(0.4)
  for (const h of [0, 1]) {
    s.hands[h].tea = 210 + 30*h
    assert.equal(use('取杯', h), undefined)
    use('倒掉', h)
  }
  assert.equal(s.ledger.cupWaste.filled, 2)
  const cam = new T.PerspectiveCamera()
  cam.position.set(-3.97, 1.57, 1.54)
  cam.rotation.set(-0.83, 0, 0, 'YXZ')
  cam.updateMatrixWorld()
  const opening = [false, false]
  for (let i = 0; i < 33; i++) {
    const moves = step(0.01)
    for (const [h,m] of moves.entries()) {
      assert.equal(m.cup.tea, 210 + 30*h)
      const g = new T.Group()
      g.position.set(h ? 0.23 : -0.23, -0.34, -0.58)
      cam.add(g)
      motion.pose(cam, g, m, s)
      const rim = g.localToWorld(new T.Vector3(0, 0.28, 0))
      if (rim.z < 0.56) {
        opening[h] = true
        assert.ok(Math.abs(rim.y - 0.51) < 0.005)
        assert.ok(Math.abs(rim.x + 3.97 - (h ? 0.108 : -0.108)) < 0.005)
      }
      cam.remove(g)
    }
  }
  assert.deepEqual(opening, [true, true])
  assert.deepEqual(step(0.02), [null, null])
  assert.equal(s.ledger.wasteTea, 450)
})

test('散买后立刻归架从当帧折回，在前后台都先提离散杯，再越过已付列', () => {
  for (const spot of ['左二', '后台']) for (const dt of [0.01,0.05,0.12,0.18]) {
    const { s, use, step, motion } = fixture()
    s.layout.取杯 = spot
    const [x,z] = spots[spot]
    const cam = new T.PerspectiveCamera()
    cam.position.set(x, 1.57, 1.54)
    cam.rotation.set(-0.2, z ? Math.PI : 0, 0, 'YXZ')
    cam.updateMatrixWorld()
    const g = new T.Group()
    function sample(dt) {
      g.position.set(-0.23, -0.34, -0.58)
      g.quaternion.identity()
      motion.pose(cam, g, step(dt)[0], s)
      return cam.localToWorld(g.position.clone())
    }
    use('取杯')
    const p = sample(dt)
    use('取杯')
    assert.ok(p.distanceTo(sample(0)) < 1e-8)
    const over = sample(0.114)
    assert.ok(over.y > 1.39)
    use("取杯")
    assert.ok(over.distanceTo(sample(0)) < 1e-8)
    use("取杯")
    assert.ok(over.distanceTo(sample(0)) < 1e-8)
    assert.ok((over.z - z) * (z ? -1 : 1) > -0.095 && Math.abs(over.z-z)<0.14)
    assert.ok(Math.abs(sample(0.075).z - z - (z ? -0.14 : 0.14)) < 1e-7)
  }
})
