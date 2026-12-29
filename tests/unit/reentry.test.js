import test from 'node:test'
import assert from 'node:assert/strict'
import { returnToAisle, clearance, footprint, carryStep } from '../../src/aisle.js'
import { keepInShop } from '../../src/stance.js'

const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
const start = { x: 0, z: 1.54, yaw: 0.7 }
test('原位无人和刚好贴边不改位置，抱箱或接料只提醒', () => {
  assert.equal(returnToAisle(start, []), undefined)
  assert.equal(returnToAisle(start, [{ ...start, x: clearance }]), undefined)
  assert.equal(returnToAisle(start, [start], true), start)
  const q = returnToAisle(start, [{ ...start, x: 0.45 }])
  assert.ok(q.x < 0 && distance(start, q) < 0.06)
})
test('同位复工保留视角，靠台、墙角、冰柜旁不穿柜，不跨过搭档', () => {
  for (const x of [-4.1, -3.1, -2.06, -1.06, 0, 3.31, 4.1]) {
    for (const z of [0.85, 1.54, 2.59, 3.3]) {
      const p = keepInShop({ ...start, x, z })
      const q = returnToAisle(p, [p])
      assert.ok(
        distance(p, q) >= clearance && distance(p, q) <= 0.55,
        JSON.stringify({ p, q }),
      )
      assert.deepEqual(keepInShop({ ...q }), q)
      assert.equal(q.yaw, p.yaw)
      assert.deepEqual(carryStep(p, q, false, p, []), q)
    }
  }
})
test('避让搬箱、伸手和托杯，没地方站时不推开其他人', () => {
  const crate = footprint(start, 'crate')
  const arm = {
    x: -1,
    z: 1.54,
    armLane: { x: 1, z: 0, length: 1, radius: 0.32 },
  }
  const cup = { x: 0.47, z: 1.54, cupClearance: 0.32 }
  const q = returnToAisle(start, [...crate, arm, cup])
  assert.ok(crate.every((o) => distance(o, q) >= clearance))
  assert.ok(distance(q, cup) >= 0.32)
  assert.ok(q.z >= start.z + 0.32)
  const people = [
    start,
    ...[-1, 1].flatMap((d) => [
      { ...start, x: d * 0.52 },
      { ...start, z: start.z + d * 0.52 },
    ]),
  ]
  assert.equal(returnToAisle(start, people), start)
})

test('后柜转角不抄近路，返回路线全程留在过道', () => {
  let moved = 0
  for (const edge of [-3.1, -2.06, -1.06, 3.31]) {
    for (const offset of [-0.2, -0.01, 0, 0.01, 0.2]) {
      const p = keepInShop({ ...start, x: edge + offset, z: 2.64 })
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16
        const other = keepInShop({
          x: p.x + Math.cos(a) * 0.14,
          z: p.z + Math.sin(a) * 0.14,
        })
        const end = returnToAisle(p, [other])
        if (end === p) continue
        moved++
        for (let j = 1; j <= 20; j++) {
          const q = {
            x: p.x + ((end.x - p.x) * j) / 20,
            z: p.z + ((end.z - p.z) * j) / 20,
          }
          assert.ok(distance(q, keepInShop({ ...q })) < 1e-8)
        }
      }
    }
  }
  assert.ok(moved > 400, String(moved))
})

test('复工点夹在瓜箱两个碰撞点中间，垂直退出，不穿过搬箱人', () => {
  for (let i = 0; i < 64; i++) {
    const carrier = { x: 0, z: 1.72, yaw: (Math.PI * i) / 32 }
    const hull = footprint(carrier, 'crate')
    const p = {
      x: (hull[1].x + hull[2].x) / 2,
      z: (hull[1].z + hull[2].z) / 2,
      yaw: 0,
    }
    if (p.z < 1.35 || p.z > 2.09) continue
    const q = returnToAisle(p, hull)
    assert.ok(
      hull.every((o) => distance(o, q) >= clearance),
      JSON.stringify({ p, q, hull }),
    )
    assert.ok(distance(q, p) <= 0.55)
  }
})
