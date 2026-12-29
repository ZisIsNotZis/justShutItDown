import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clearance,
  waypoint,
  pouringLane,
  footprint,
  crateReach,
  trayReach,
  pacedYaw,
  carryStep,
  passStep,
} from '../../src/aisle.js'
import { relay } from '../../tools/sim/simulate-relay.mjs'
import { act, tick, restore } from '../../src/shop.js'

function start() {
  const s = relay()
  act(s, '接杯区域', 0)
  act(s, '接杯区域', 0)
  act(s, '联动泵', 0)
  return s
}
function trace(s, people, n) {
  let detour = false
  for (let i = 0; i < n; i++) {
    const { x, z } = s.staff
    tick(s, 0.1, people)
    const w = s.staff
    assert.ok(Math.hypot(w.x - x, w.z - z) <= 0.155001)
    assert.ok(w.z >= 0.88 && w.z <= 2.52)
    if (w.hands.some(Boolean) && w.z > 1.61) detour = true
    for (const p of people) {
      for (let k = 0; k <= 10; k++)
        assert.ok(
          Math.hypot(
            x + ((w.x - x) * k) / 10 - p.x,
            z + ((w.z - z) * k) / 10 - p.z,
          ) >=
            clearance - 1e-7,
        )
    }
  }
  return detour
}
test('单人占前排过道，双手持杯绕到背后，恢复不漏单', () => {
  let s = start()
  const people = [{ x: 0, z: 1.26 }]
  assert.ok(trace(s, people, 92))
  assert.ok(s.staff.hands.some(Boolean))
  s = restore(JSON.parse(JSON.stringify(s)))
  trace(s, people, 350)
  assert.equal(s.staff.served, 5)
  assert.equal(s.money, 43)
})
test('两人封住过道时在同侧取冰，等通路恢复再去封杯', () => {
  const s = start()
  for (let i = 0; i < 90 && !s.staff.hands.every(Boolean); i++) tick(s, 0.1)
  assert.ok(s.staff.hands.every(Boolean))
  const people = [
    { x: 0, z: 1.22 },
    { x: 0, z: 2.14 },
  ]
  trace(s, people, 25)
  assert.equal(s.staff.task, '借过一下！')
  assert.equal(s.staff.target, '封杯')
  assert.equal(s.staff.x, -2.64)
  assert.equal(s.staff.z, 2.24)
  assert.equal(s.ice.bin, 12)
  assert.equal(s.ice.reserve, 22)
  assert.ok(s.staff.hands.every((c) => c?.ice))
  trace(s, people, 10)
  assert.equal(s.staff.x, -2.64)
  assert.equal(s.staff.served, 0)
  people[1].x = 1.7
  trace(s, people, 450)
  assert.equal(s.staff.served, 5)
})
test('绕行时杯子被玩家拿走，取消原定接杯动作', () => {
  const s = start()
  const people = [{ x: 0, z: 1.35 }]
  for (let i = 0; i < 60 && s.staff.task !== '接杯'; i++) trace(s, people, 1)
  assert.equal(s.staff.task, '接杯')
  assert.equal(s.staff.target, 3)
  act(s, 3, 0)
  assert.equal(s.hands[0].label.n, 1)
  trace(s, people, 400)
  assert.equal(s.staff.served, 4)
  assert.equal(s.hands[0].label.n, 1)
})
test('目标被占不能隔人操作，靠得过近允许后退', () => {
  const start = { x: 0, z: 1.12 },
    goal = { x: 1, z: 1.12 }
  assert.equal(waypoint(start, goal, goal), null)
  assert.equal(waypoint(start, goal, { x: -0.2, z: 1.12 }), goal)
})
test('一二号杯位被占，先接后面三杯，玩家离开后再取前两杯', () => {
  const s = start()
  trace(s, [{ x: -1.91, z: 1.12 }], 340)
  assert.equal(s.staff.served, 3)
  assert.deepEqual(
    s.slots.slice(3, 5).map((c) => c.label.n),
    [1, 2],
  )
  assert.equal(s.staff.task, '借过一下！')
  tick(s, 20)
  assert.equal(s.staff.served, 5)
})
test('第二杯站位临时被占，先送已在手中的一杯', () => {
  const s = start()
  for (let i = 0; i < 80 && !s.staff.hands[1]; i++) tick(s, 0.1)
  assert.equal(s.staff.hands[1].label.n, 1)
  trace(s, [{ x: -1.51, z: 1.12 }], 60)
  assert.equal(s.staff.served, 1)
  assert.equal(s.slots[4].label.n, 2)
})

test('搬台迎面和侧向扫过均不能穿人，急转重叠后可退开', () => {
  const a = { x: 0, z: 1.54, yaw: -Math.PI / 2 },
    b = { x: 2, z: 1.54, yaw: 0 }
  assert.ok(Math.abs(carryStep(a, { ...a, x: 4 }, true, b).x - 1.072) < 1e-7)
  assert.ok(
    Math.abs(carryStep(b, { ...b, x: -3 }, false, a, null, true).x - 0.928) <
      1e-7,
  )
  const obstacle = { x: 0.438, z: 2.2 }
  assert.ok(
    Math.abs(carryStep(a, { ...a, z: 2.5 }, true, null, obstacle).z - 1.71) <
      1e-7,
  )
  const close = { ...b, x: 0.77 }
  assert.equal(carryStep(a, { ...a, x: -0.1 }, true, close).x, -0.1)
  assert.equal(carryStep(a, { ...a, x: 0.1 }, true, close).x, 0)
  const slide = carryStep(
    { ...a, x: 1.072 },
    { ...a, x: 1.15, z: 1.62 },
    true,
    b,
  )
  assert.ok(Math.abs(slide.x - 1.072) < 1e-7)
  assert.equal(slide.z, 1.62)
})
test('搬台占满前排，阿满绕到后排端完五杯', () => {
  const s = start()
  const people = footprint({ x: 0, z: 1.55, yaw: 0 }, true)
  assert.ok(trace(s, people, 460))
  assert.equal(s.staff.served, 5)
})
test('普通当班只占身体，迎面停步，退到第二排可通过，重连重叠可退出', () => {
  const a = { x: -1, z: 1.54, yaw: 0 },
    b = { x: 0, z: 1.54, yaw: Math.PI / 2 }
  const move = (from, x, z) => carryStep(from, { x, z, yaw: 0 }, false, b)
  const stop = move(a, 2, 1.54)
  assert.ok(Math.abs(stop.x + clearance) < 1e-8)
  const aside = move(stop, stop.x, 2.1)
  assert.equal(move(aside, 2, 2.1).x, 2)
  assert.equal(move(b, 1, 1.54).x, 1)
})

test('抱瓜箱转向时四角留在两排台面之间', () => {
  for (let i = 0; i < 72; i++) {
    const yaw = (i * Math.PI) / 36,
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    for (const x of [-4.08, 4.08])
      for (const z of [0.88, 2.52]) {
        const p = carryStep({ x: 0, z: 1.54 }, { x, z, yaw }, 'crate')
        for (const a of [-0.37, 0.37])
          for (const b of [-0.225, 0.225]) {
            const X = p.x + a * c + (b - crateReach) * s,
              Z = p.z - a * s + (b - crateReach) * c
            assert.ok(Math.abs(X) <= 4.480001 && Z >= 0.589999 && Z <= 2.820001)
          }
      }
  }
})
test('瓜箱侧沿挡住迎面店员和搭档，退回仍然畅通', () => {
  const from = { x: 0, z: 2.52, yaw: 0 },
    to = { ...from, z: 1.41 }
  const other = { x: 0.54, z: 0.96, yaw: 0 }
  for (const actors of [
    [other, null],
    [null, other],
  ]) {
    const p = carryStep(from, to, 'crate', ...actors)
    assert.ok(p.z > to.z)
    assert.deepEqual(carryStep(p, from, 'crate', ...actors), from)
    assert.equal(waypoint(other, to, footprint(p, 'crate')), null)
  }
  assert.ok(
    carryStep(other, { ...other, z: 2.52 }, false, from, null, 'crate').z < 2,
  )
})

test('半圈快转两端都空，途中遇见搭档或店员会停，反向可退', () => {
  for (const sign of [-1, 1]) {
    const a = { x: 0, z: 1.54, yaw: 0 },
      b = { x: -sign * 0.9, z: 1.54, yaw: 0 }
    for (const args of [
      [b, null],
      [null, b],
    ]) {
      const stop = carryStep(a, { ...a, yaw: sign * Math.PI }, 'crate', ...args)
      assert.ok(sign * stop.yaw > 0 && sign * stop.yaw < Math.PI / 2)
      for (const d of footprint(stop, 'crate'))
        assert.ok(Math.hypot(d.x - b.x, d.z - b.z) >= clearance)
      assert.deepEqual(carryStep(stop, a, 'crate', ...args), a)
      assert.equal(
        carryStep(a, { ...a, yaw: -sign * Math.PI }, 'crate', ...args).yaw,
        -sign * Math.PI,
      )
    }
  }
})
test('碰到搭档手上的箱子也要停，贴柜转身不能把身体挤进人群', () => {
  const a = { x: 0, z: 1.54, yaw: 0 },
    b = { x: -1.45, z: 1.54, yaw: -Math.PI / 2 }
  assert.ok(
    carryStep(a, { ...a, yaw: Math.PI }, 'crate', b, null, 'crate').yaw <
      Math.PI / 2,
  )
  const c = { x: 0, z: 0.9, yaw: Math.PI },
    d = { x: 0, z: 1.55 }
  const p = carryStep(c, { ...c, yaw: 0 }, 'crate', d)
  assert.ok(p.yaw > 0 && d.z - p.z >= clearance)
})

test('贴台甩半圈按搬箱步速退开，空旷处不拖慢转头', () => {
  for (const hz of [30, 60, 144]) {
    let p = { x: 0, z: 0.85, yaw: Math.PI }
    for (let i = 0; i < hz && p.yaw !== 0; i++) {
      const yaw = pacedYaw(p, -p.yaw, 1.43 / hz)
      const next = carryStep(p, { ...p, yaw }, 'crate')
      assert.ok(Math.hypot(next.x - p.x, next.z - p.z) <= 1.43 / hz + 1e-8)
      p = next
    }
    assert.equal(p.yaw, 0)
  }
  assert.equal(pacedYaw({ x: 0, z: 1.54, yaw: 0 }, Math.PI, 0.01), Math.PI)
})

test('贴台分茶时绕到身后，停流后恢复台前通行', () => {
  const p = { x: -1.4, z: 1.54 },
    pad = [-1.4, 0.42]
  const start = { x: -0.65, z: 1.04 },
    end = { x: -2.04, z: 1.12 }
  const front = waypoint(start, end, pouringLane(p))
  assert.ok(front.z < p.z && Math.abs(front.x - p.x) < 0.245)
  assert.equal(waypoint(front, end, pouringLane(p)), end)
  const lane = pouringLane(p, pad)
  let w = start,
    rear = false
  for (let i = 0; i < 25 && w !== end; i++) {
    const next = waypoint(w, end, lane)
    assert.ok(next)
    for (let k = 1; k <= 20; k++) {
      const x = w.x + ((next.x - w.x) * k) / 20,
        z = w.z + ((next.z - w.z) * k) / 20
      if (Math.abs(x - p.x) < 0.245) assert.ok(z > p.z)
      if (z > 2) rear = true
    }
    w = next
  }
  assert.ok(rear)
  assert.equal(w, end)
})

test('相向横移时侧身通过，不被连续重算的避让点推着倒走', () => {
  for (const side of [-1, 1]) {
    for (const rear of [false, true]) {
      const depth = (z) => (rear ? 3.4 - z : z)
      for (let cm = 144; cm <= 160; cm++) {
        let worker = { x: side * 0.61, z: depth(1.17) }
        let player = { x: side * 1.06, z: depth(cm / 100), yaw: 0 }
        const goal = { x: side * 1.7, z: depth(1.12) }
        for (let i = 0; i < 10 && side * (player.x - worker.x) >= 0; i++) {
          const point = waypoint(worker, goal, player)
          assert.ok(point)
          const dx = point.x - worker.x,
            dz = point.z - worker.z
          const scale = Math.min(1, 0.155 / Math.hypot(dx, dz))
          const nearest = Math.max(
            0,
            Math.min(
              scale,
              ((player.x - worker.x) * dx + (player.z - worker.z) * dz) /
                (dx * dx + dz * dz),
            ),
          )
          assert.ok(
            Math.hypot(
              worker.x + nearest * dx - player.x,
              worker.z + nearest * dz - player.z,
            ) >=
              clearance - 1e-8,
          )
          worker = { x: worker.x + scale * dx, z: worker.z + scale * dz }
          player = carryStep(
            player,
            { ...player, x: player.x - side * 0.225 },
            false,
            null,
            [worker],
          )
          assert.ok(
            Math.hypot(worker.x - player.x, worker.z - player.z) >=
              clearance - 1e-8,
          )
        }
        assert.ok(
          side * (worker.x - player.x) > 0,
          JSON.stringify({ cm, side, rear, worker, player }),
        )
      }
    }
  }
})

test('联机端杯错开肩膀后沿切线绕行，主机逐段复核，左右和帧率不改变通行结果', () => {
  for (const hz of [10, 20, 30, 60, 90, 120, 144]) {
    for (const sign of [-1, 1]) {
      for (const depth of [-0.32, 0.32]) {
        const peer = { x: 0, z: 1.54 }
        let a = { x: -sign, z: peer.z + depth, yaw: 0 }
        const stride = 2.25 / hz
        for (let i = 0; i < hz; i++) {
          const b = passStep(a, { ...a, x: a.x + sign * stride }, peer, [])
          assert.ok(Math.hypot(b.x - a.x, b.z - a.z) <= stride + 1e-8)
          assert.ok(Math.hypot(b.x, b.z - peer.z) >= clearance - 1e-8)
          assert.deepEqual(carryStep(a, b, false, peer, []), b)
          a = b
        }
        assert.ok(sign * a.x > 0.7, JSON.stringify({ hz, a }))
      }
    }
  }
})
test('联机交接正面站稳，靠柜台不越界，第三人挡路不能挤过', () => {
  for (const [z, peerZ] of [
    [1.54, 1.54],
    [1.4, 1.54],
    [0.85, 1.17],
    [2.59, 2.27],
    [1.22, 1.54],
  ]) {
    let a = { x: -1, z, yaw: 0 }
    const peer = { x: 0, z: peerZ }
    const staff = z === 1.22 ? [{ x: 0, z: 0.9 }] : []
    for (let i = 0; i < 50; i++) {
      a = passStep(a, { ...a, x: a.x + 0.08 }, peer, staff)
      assert.ok(a.z >= 0.85 && a.z <= 2.59)
      for (const p of [peer, ...staff])
        assert.ok(Math.hypot(a.x - p.x, a.z - p.z) >= clearance - 1e-8)
    }
    assert.ok(a.x < 0)
    if (!staff.length) assert.equal(a.z, z)
  }
})

test('搬台左右半转时不能扫过搭档或店员，即便起点和终点都够远', () => {
  for (const sign of [-1, 1]) {
    const start = { x: 0, z: 1.54, yaw: 0 }
    const end = { ...start, yaw: sign * Math.PI }
    const person = { x: -sign * 0.8, z: 1.54, yaw: 0 }
    for (const others of [
      [person, null],
      [null, person],
    ]) {
      const stop = carryStep(start, end, true, ...others)
      assert.ok(sign * stop.yaw > 0 && sign * stop.yaw < Math.PI / 2)
      for (const p of footprint(stop, true))
        assert.ok(Math.hypot(p.x - person.x, p.z - person.z) >= clearance)
      assert.deepEqual(carryStep(stop, start, true, ...others), start)
    }
  }
})
test('托盘把手和面牌四角在贴墙转身时不进柜台', () => {
  for (let i = 0; i < 180; i++) {
    const yaw = (i * Math.PI) / 90,
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    for (const x of [-4.1, 4.1])
      for (const z of [0.85, 2.59]) {
        const p = carryStep({ x: 0, z: 1.54 }, { x, z, yaw }, true)
        for (const a of [-0.28, 0.28])
          for (const b of [-0.272, 0.272]) {
            const X = p.x + a * c + (b - trayReach) * s,
              Z = p.z - a * s + (b - trayReach) * c
            assert.ok(Math.abs(X) <= 4.480001 && Z >= 0.589999 && Z <= 2.820001)
          }
      }
  }
})

test('单人和联机错肩绕过两名店员，抄近路也须通过逐段碰撞检查', () => {
  for (const hz of [10, 30, 60, 144])
    for (const sign of [-1, 1])
      for (const peer of [null, { x: -2, z: 2.4 }]) {
        const workers = [
          { x: -0.55, z: 1.54 },
          { x: 0.55, z: 1.54 },
        ]
        let a = { x: -1.4 * sign, z: 1.86, yaw: 0 }
        const stride = 2.25 / hz
        for (let i = 0; i < Math.ceil(1.35 * hz); i++) {
          const b = passStep(
            a,
            { ...a, x: a.x + stride * sign },
            peer,
            workers,
            workers,
          )
          assert.ok(Math.hypot(b.x - a.x, b.z - a.z) <= stride + 1e-8)
          const checked = carryStep(a, b, false, peer, workers)
          assert.ok(Math.hypot(checked.x - b.x, checked.z - b.z) < 1e-9)
          a = b
        }
        assert.ok(a.x * sign > 1.25)
      }
})

test('正面交接、伸手递杯和搬箱都不触发自动绕行', () => {
  for (const worker of [
    { x: 0, z: 1.86 },
    { x: 0, z: 1.54, hands: [{ tool: '瓜箱' }] },
    { x: 0.6, z: 1.54 },
  ]) {
    const from = { x: -0.4, z: 1.86, yaw: 0 }
    const to = { ...from, x: -0.1 }
    const space = worker.x
      ? [worker, { x: -0.08, z: 1.69, cupClearance: 0.32 }]
      : [worker]
    assert.deepEqual(
      passStep(from, to, null, space, [worker]),
      carryStep(from, to, false, null, space),
    )
  }
})
