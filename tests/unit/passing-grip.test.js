import test from 'node:test'
import assert from 'node:assert/strict'
import { passingGrip, tuckCup, carryingCups } from '../../src/passing-grip.js'
import { clearance } from '../../src/aisle.js'

test('同向双人端四杯，前后错开或左右交错时杯沿避开搭档和其他杯', () => {
  function cups(a, b, depth) {
    const grip = passingGrip(a, 0, b, 0)
    return [0, 1].map((h) => {
      const p = { x: h ? 0.23 : -0.23, z: -depth }
      if (grip) tuckCup(p, h, grip)
      const x = a.x + p.x,
        z = a.z + p.z
      const gap = Math.hypot(
        Math.max(0, Math.abs(x - b.x) - 0.198),
        Math.max(0, Math.abs(z - b.z) - 0.148),
      )
      assert.ok(gap > 0.101)
      return { x, z }
    })
  }
  const a = { x: 0, z: 0 }
  for (let cm = -110; cm <= 110; cm++)
    for (let dz = -110; dz <= 110; dz++) {
      const b = { x: cm / 100, z: dz / 100 }
      if (Math.hypot(b.x, b.z) < clearance - 1e-8) continue
      const four = [...cups(a, b, 0.53), ...cups(b, a, 0.336)]
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < i; j++) {
          assert.ok(
            Math.hypot(four[i].x - four[j].x, four[i].z - four[j].z) > 0.202,
          )
        }
    }
})
test('转身换柜台沿用同一姿势，递杯、接料、拿工具不抢动作', () => {
  const a = { x: 0, z: 0 },
    b = { x: 0, z: -0.51 }
  assert.equal(passingGrip(a, 0, b, Math.PI), undefined)
  const back = passingGrip(a, Math.PI, { x: 0, z: 0.51 }, Math.PI)
  assert.equal(back.depth, passingGrip(a, 0, b, 0).depth)
  const s = { time: 4, day: 1 }
  assert.ok(carryingCups(s, [{ tea: 175 }, null]))
  assert.ok(!carryingCups({ ...s, offer: {} }, [{}, null]))
  for (const item of [
    { dose: {} },
    { drop: {} },
    { tool: '珍珠勺' },
    { atBlender: true },
    { dropFruit: { pad: '手中', day: 1, at: 3.8 } },
  ])
    assert.ok(!carryingCups(s, [{}, item]))
})

test('贴着前台，已让出台沿的手不会被搭档推回去', () => {
  const grip = passingGrip({ x: 0, z: 0.85 }, 0, { x: 0.5, z: 0.85 }, 0)
  const point = { x: 0.23, z: -0.16 }
  tuckCup(point, 1, grip)
  assert.equal(point.z, -0.16)
})

import { meetingGrip, meetCup } from '../../src/passing-grip.js'
test('四种左右手组合，从递到接连续，三杯不相碰', () => {
  for (const lane of [0, 4.1, -4.1])
    for (const d of [0.48, 0.65, 0.74, 0.81, 1, 1.38])
      for (const h of [0, 1])
        for (const from of [0, 1]) {
          if (h === from && d < 0.74) continue
          const poses = [
            { x: lane, z: 2.4, yaw: 0.79 },
            { x: lane, z: 2.4 - d, yaw: Math.PI - 0.81 },
          ]
          const grips = poses.map((p, i) =>
            meetingGrip(p, p.yaw, poses[1 - i], poses[1 - i].yaw),
          )
          function point(s, i, hand) {
            const p = { x: 0, y: 0, z: 0 }
            meetCup(p, hand, grips[i], s, i, i === 0)
            assert.equal(grips[i].blocked, false)
            const { z, yaw } = poses[i]
            return [
              lane + p.x * Math.cos(yaw) + p.z * Math.sin(yaw),
              p.y,
              z - p.x * Math.sin(yaw) + p.z * Math.cos(yaw),
            ]
          }
          for (const start of [0, 0.5, 1]) {
            const initial = point(
              {
                time: start * 0.18,
                offer: { h: from, at: 0, mine: true },
                hands: [{}, {}],
              },
              0,
              from,
            )
            for (let j = 0; j <= 64; j++) {
              const s = {
                time: j * 0.005,
                cupCatch: { seat: 1, h, from, at: 0, start },
              }
              const pts = [
                point(s, 1, h),
                point(s, 1, 1 - h),
                point(s, 0, 1 - from),
              ]
              if (!j)
                initial.forEach((v, k) =>
                  assert.ok(Math.abs(v - pts[0][k]) < 1e-8),
                )
              for (const [k, [x, , z]] of pts.entries()) {
                for (const other of pts.slice(k + 1))
                  assert.ok(Math.hypot(x - other[0], z - other[2]) > 0.215)
                assert.ok(Math.abs(x) + 0.107 < 4.35)
                for (const body of poses)
                  assert.ok(Math.hypot(x - lane, z - body.z) > 0.36)
              }
            }
          }
        }
})

test('沿前台和后柜递杯，双方的杯底与袖套留在过道里', () => {
  for (const z of [0.85, 2.59])
    for (const d of [0.49, 0.81, 1.18, 1.38]) {
      for (const dir of [-1, 1]) {
        const a = { x: 0, z },
          b = { x: dir * d, z }
        const yaw = (-dir * Math.PI) / 2
        const grip = meetingGrip(a, yaw, b, -yaw)
        assert.equal(grip.blocked, false)
        for (const h of [0, 1])
          for (const mine of [true, false])
            for (let i = 0; i <= 18; i++) {
              const p = { x: 0, y: 0, z: 0 }
              meetCup(
                p,
                h,
                grip,
                {
                  time: i / 100,
                  offer: { at: 0, h, mine },
                  partner: { hands: [{}, {}] },
                },
                0,
                true,
              )
              const centre = z + dir * p.x
              assert.ok(centre >= 0.69 - 1e-8 && centre <= 2.69 + 1e-8)
            }
      }
    }
})
