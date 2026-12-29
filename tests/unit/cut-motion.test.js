import { Vector3, Euler } from 'three'
import { boardFlesh } from '../../src/produce-view.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick } from '../../src/shop.js'
import { packSave, unpackSave } from '../../src/saves.js'
import {
  cutX,
  manualPose,
  fruitFlight,
  observeLandings,
  contact,
  chunkTurn,
  chunkCount,
  chunkPose,
  trayChunk,
  counterChunk,
  portionX,
} from '../../src/cut-motion.js'
import { chopInterval, washSeconds } from '../../src/melon.js'

function prepare(tray = false) {
  const s = fresh()
  if (tray) s.layout.加瓜 = '后台'
  act(s, '取瓜', 0)
  act(s, '洗瓜', 0)
  tick(s, washSeconds)
  act(s, '洗瓜', 0)
  act(s, '切瓜', 0)
  return s
}
function close(a, b) {
  assert.ok(Math.abs(a - b) < 1e-7, a + ' vs ' + b)
}
for (const tray of [false, true])
  test(
    tray
      ? '右侧接瓜盒，越过切配机侧边后落进对应格'
      : '两排果料，五次分切按右到左顺序从板面到达各自落点',
    () => {
      let s = prepare(tray)
      for (let n = 1; n <= 7; n++) {
        act(s, '切瓜', 1)
        if (n <= 2) {
          assert.equal(fruitFlight(s), null)
          tick(s, chopInterval)
          continue
        }
        const f = fruitFlight(s)
        assert.equal(f.tray, tray)
        assert.equal(f.first, tray ? n - 3 : chunkCount(n - 3))
        assert.equal(f.end, tray ? n - 2 : chunkCount(n - 2))
        assert.ok(f.end - f.first <= 3)
        const portions = s.melon + s.prep.catchDates.length
        assert.equal(portions, n - 2)
        for (let j = f.first; j < f.end; j++) {
          close(chunkPose(f, j)[0], -3 + portionX(n - 3))
          const end = chunkPose({ ...f, t: 1 }, j)
          const [x, y, z] = tray ? trayChunk(j) : counterChunk(j)
          close(end[0], -2.4 + x)
          close(end[1], tray ? 0.966 + y : y)
          close(end[2], tray ? 0.43 + z : z)
          for (let i = 0; i <= 100; i++) {
            const [px, py, pz] = chunkPose({ ...f, t: i / 100 }, j)
            if (tray && px < -2.72) assert.ok(pz < 0.2)
            assert.ok(py >= 1.049)
          }
        }
        tick(s, chopInterval * 0.5)
        const mid = fruitFlight(s)
        s = unpackSave(packSave(s))
        assert.deepEqual(fruitFlight(s), mid)
        tick(s, chopInterval * 0.5 + 0.001)
        assert.equal(fruitFlight(s), null)
      }
    },
  )
test('一落刀就取料或端盒，不能在空台上再落一次；弃掉半瓜也不能凭空飞出果块', () => {
  for (const tray of [false, true]) {
    const s = prepare(tray)
    for (let n = 0; n < 2; n++) {
      act(s, '切瓜', 0)
      tick(s, chopInterval)
    }
    act(s, '切瓜', 0)
    assert.ok(fruitFlight(s))
    if (!tray) act(s, '取杯', 1)
    act(s, tray ? '接瓜盒' : '加瓜', 1)
    assert.equal(fruitFlight(s), null)
    assert.ok(tray ? s.hands[1].count === 1 : s.hands[1].fruit)
  }
  const s = prepare()
  act(s, '切瓜', 1)
  act(s, '弃板瓜', 0)
  assert.equal(fruitFlight(s), null)
})
for (const tray of [false, true]) {
  test(
    (tray ? '接瓜盒' : '果料台') + ' · 每份只响一次，低帧率跨过下一刀也不漏响',
    () => {
      for (const hz of [10, 25, 60, 144]) {
        const s = prepare(tray)
        const observe = observeLandings()
        const heard = []
        for (let i = 0; i < hz * 2.4; i++) {
          if (s.prep.board) act(s, '切瓜', 0)
          const event = observe(s, fruitFlight(s))
          if (event) heard.push(event)
          tick(s, 1 / hz)
        }
        assert.equal(heard.length, 5, String(hz))
        assert.equal(new Set(heard.map((e) => e.at)).size, 5)
        assert.ok(heard.every((e) => e.tray === tray))
      }
    },
  )
  test(
    (tray ? '接瓜盒' : '果料台') + ' · 飞行中取走不响，落地后读档不补响',
    () => {
      const s = prepare(tray)
      for (let i = 0; i < 2; i++) {
        act(s, '切瓜', 0)
        tick(s, chopInterval)
      }
      act(s, '切瓜', 0)
      const observe = observeLandings()
      observe(s, fruitFlight(s))
      tick(s, 0.1)
      const restored = unpackSave(packSave(s))
      const after = observeLandings()
      after(restored, fruitFlight(restored))
      if (!tray) act(s, '取杯', 1)
      act(s, tray ? '接瓜盒' : '加瓜', 1)
      tick(s, 0.09)
      tick(restored, 0.09)
      assert.equal(observe(s, fruitFlight(s)), undefined)
      assert.equal(after(restored, fruitFlight(restored)).tray, tray)
      const late = observeLandings()
      late(restored, fruitFlight(restored))
      tick(restored, 0.05)
      assert.equal(late(restored, fruitFlight(restored)), undefined)
    },
  )
}
test('飞到接料平面后只竖直轻弹，接触后不再翻转，末帧方向对齐静止果块', () => {
  for (const tray of [false, true]) {
    for (let j = 0; j < (tray ? 5 : 24); j++) {
      const f = { tray, index: 2, first: j, end: j + 1, t: contact }
      const [x, y, z] = chunkPose(f, j)
      const mid = chunkPose({ ...f, t: 0.9 }, j)
      close(mid[0], x)
      close(mid[1] - y, 0.009)
      close(mid[2], z)
      const turn = chunkTurn(f, j)
      assert.deepEqual(chunkTurn({ ...f, t: 1 }, j), turn)
      close(Math.cos(turn[0]), 1)
      close(Math.cos(turn[1]), Math.cos(tray ? 0 : j))
      close(Math.sin(turn[1]), Math.sin(tray ? 0 : j))
    }
  }
})

test('两帧之间上一份落地且下一刀已切，分别记两次落地', () => {
  const s = prepare()
  const observe = observeLandings()
  for (let i = 0; i < 2; i++) {
    act(s, '切瓜', 0)
    tick(s, chopInterval)
  }
  act(s, '切瓜', 0)
  const first = s.prep.lastCut
  tick(s, 0.14)
  assert.equal(observe(s, fruitFlight(s)), undefined)
  tick(s, 0.1)
  act(s, '切瓜', 0)
  assert.equal(observe(s, fruitFlight(s)).at, first)
  tick(s, 0.18)
  assert.equal(observe(s, fruitFlight(s)).at, s.prep.lastCut)
  assert.equal(observe(s, fruitFlight(s)), undefined)
})

test('去皮后每刀露出一面，剩余整块贴板，切面对应刚落刀的位置', () => {
  for (let n = 0; n < 5; n++) {
    const mesh = boardFlesh(n)
    mesh.computeBoundingBox()
    const { min, max } = mesh.boundingBox
    close(min.x, cutX(7))
    close(max.x, n ? cutX(n + 2) : -cutX(7))
    close(min.y + 1.074, 1.012)
    close(max.x - min.x, 0.079 * (5 - n))
    mesh.dispose()
  }
})
test('左右手刀刃脱离果肉再横移，回正落到下一刀，松手停在高位', () => {
  for (const hand of [0, 1])
    for (let n = 2; n <= 6; n++) {
      const s = { time: 0, prep: { lastCut: 0, stroke: { n, hand } } }
      close(manualPose(s).x, cutX(n))
      for (let i = 0; i <= 100; i++) {
        s.time = (chopInterval * i) / 100
        const { x, y, yaw, tilt, roll } = manualPose(s)
        if (i === 50) assert.equal(Math.sign(yaw), hand ? 1 : -1)
        const turning = Math.abs(yaw) > 1e-8 || Math.abs(roll) > 1e-8
        const moving =
          Math.abs(x - cutX(n)) > 1e-8 && Math.abs(x - cutX(n + 1)) > 1e-8
        if (turning || moving) {
          for (const z of [-0.123, 0.123])
            for (const edge of [-0.003, 0.003]) {
              const tip = new Vector3(edge, -0.045, z).applyEuler(
                new Euler(tilt, yaw, roll, 'YXZ'),
              )
              assert.ok(tip.y + y > 1.136 + (n === 2 ? 0.034 : 0))
            }
        }
      }
      const end = manualPose(s)
      close(end.x, cutX(n + 1))
      close(end.yaw, 0)
      close(end.y - 0.045, 1.012)
      assert.ok(manualPose(s, false).y > 1.25)
    }
})

test('保冷不断落盘，分切时按到期先后插队，飞行读档只响一次', () => {
  for (const hz of [10, 25, 60, 144]) {
    let s = prepare()
    s.prep.coldUntil = s.time + 30
    const observe = observeLandings()
    const heard = []
    for (let i = 0; i < hz * 2.4; i++) {
      if (s.prep.board) act(s, '切瓜', 0)
      const f = fruitFlight(s)
      if (f && f.t > 0.35 && f.t < 0.5) {
        s = unpackSave(packSave(s))
        assert.deepEqual(fruitFlight(s), f)
      }
      const event = observe(s, f)
      if (event) heard.push(event.at)
      tick(s, 1 / hz)
    }
    assert.equal(heard.length, 5)
    assert.equal(new Set(heard).size, 5)
    assert.equal(s.melon, 5)
    assert.equal(s.prep.stroke.slot, 0)
    assert.ok(
      s.fruitDates.every(
        (date, i, all) =>
          date > s.prep.stroke.until && (!i || date > all[i - 1]),
      ),
    )
  }
})

test('先拿旧瓜不打断新瓜落盘，取走新切份再倒回不重播', () => {
  for (const cold of [true, false]) {
    const s = prepare()
    if (cold) s.prep.coldUntil = s.time + 30
    for (let n = 0; n < 3; n++) {
      act(s, '切瓜', 0)
      tick(s, chopInterval)
    }
    act(s, '切瓜', 0)
    const observe = observeLandings()
    observe(s, fruitFlight(s))
    act(s, '取杯', 1)
    act(s, '加瓜', 1)
    assert.equal(s.melon, 1)
    assert.equal(!!fruitFlight(s), !cold)
    tick(s, 0.19)
    assert.equal(!!observe(s, fruitFlight(s)), !cold)
    tick(s, 0.1)
    act(s, '切瓜', 0)
    assert.ok(fruitFlight(s))
    act(s, '瓜盆', 0)
    assert.equal(s.hands[0].count, 2)
    act(s, '瓜盆', 0)
    assert.equal(s.melon, 2)
    assert.equal(fruitFlight(s), null)
  }
})
