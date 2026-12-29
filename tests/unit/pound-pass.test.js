import test from 'node:test'
import assert from 'node:assert/strict'
import { command, room } from '../../src/coop.js'
import { cup, pads } from '../../src/prep.js'
import { trackPlaces } from '../../src/occupancy.js'
import { poundPass, sweepPose } from '../../src/pound-pass.js'

function fixture() {
  const s = room()
  s.hands[1] = { tool: '捣棒' }
  for (let i = 3; i <= 7; i++) s.slots[i] = { ...cup(), fruit: true, until: 30 }
  const p = { row: new Map(), seen: new Set(), wait: 0 }
  return {
    s,
    p,
    sweep: (hits = [], reach = () => true) => poundPass(s, 1, p, hits, reach),
  }
}
test('扫三杯不重复，离开视野和换杯都从待捣行列撤下', () => {
  const { s, p, sweep } = fixture()
  assert.equal(sweep([3, 3, 4, 5]), 3)
  assert.equal(sweep([5, 4]), undefined)
  s.slots[4] = { ...s.slots[4] }
  p.wait = 0
  assert.equal(
    sweep([4], (i) => i !== 3),
    5,
  )
  assert.deepEqual([...p.row.keys()], [5])
  s.clean.rod = true
  s.clean.rodUntil = s.time
  assert.equal(sweep(), undefined)
  assert.equal(p.row.size, 0)
})
test('连捣只接新鲜未加茶奶冰的敞口瓜杯，跳过茶阀下正在加茶的杯子', () => {
  for (const change of [
    { lid: true },
    { tea: 1 },
    { milk: 130 },
    { ice: true },
    { stale: true },
    { tainted: true },
    { label: { void: true } },
    { hits: 4 },
    { until: 0 },
  ]) {
    const { s, sweep } = fixture()
    Object.assign(s.slots[3], change)
    s.slots[1] = { ...s.slots[4] }
    s.open = true
    assert.equal(sweep([1, 3, 4]), 4)
  }
})
test('搭档加茶时杯位版本未变，主机也须阻止已发出的连捣，换杯后不跟', () => {
  const { s, p, sweep } = fixture()
  const places = trackPlaces()
  s.revisions = places.snapshot(s)
  const data = {
    id: 5,
    h: 1,
    expectedTool: '捣棒',
    repeatStrike: true,
    fruitOnly: true,
    revision: s.revisions[5],
  }
  assert.equal(sweep([5]), 5)
  command(s, 0, data)
  assert.equal(s.slots[5].hits, 1)
  s.slots[5].tea = 1
  assert.equal(places.changed(s, data), '')
  assert.match(command(s, 0, data), /连捣已停/)
  assert.equal(s.slots[5].hits, 1)
  s.slots[5] = { ...s.slots[4] }
  s.revisions = places.snapshot(s)
  p.wait = 0
  assert.equal(sweep([5]), undefined)
  assert.ok(places.changed(s, data))
})

test('回执晚到也只发送剩余锤数，前一杯的进度不阻塞下一杯', () => {
  const { s, p, sweep } = fixture()
  s.slots[3].hits = 2
  const sent = []
  for (let i = 0; i < 10; i++) {
    p.wait = 0
    if (i === 1) s.slots[3].hits = 3
    if (i === 4) s.slots[4].hits = 1
    const id = sweep([3, 4])
    if (id != null) sent.push(id)
  }
  assert.deepEqual(sent, [3, 3, 4, 4, 4, 4])
  assert.equal(p.row.size, 0)
  assert.equal(s.slots[4].hits, 1)
})
test('两遍扫过混排，冰柠檬按落点补齐，沿壁不捣瓜，缺冰和已接茶都跳过', () => {
  const { s, p, sweep } = fixture()
  for (const i of [3, 4, 5, 6])
    s.slots[i] = { ...cup(), lemon: true, ice: true, until: 90 }
  s.slots[3].juice = 1
  s.slots[3].hits = 1
  s.slots[5].ice = false
  s.slots[6].tea = 1
  s.positions[0].x = -1.56
  const pass = (edge) => {
    p.row.clear()
    p.seen.clear()
    const ids = []
    for (let k = 0; k < 12; k++) {
      p.wait = 0
      const id = sweep([3, 4, 5, 6, 7])
      if (id == null) break
      command(s, 0, {
        h: 1,
        id,
        repeatStrike: true,
        fruitOnly: true,
        rodEdge: edge,
      })
      ids.push(id)
    }
    return ids
  }
  assert.deepEqual(pass(false), [3, 4, 4, 7, 7, 7, 7])
  command(s, 0, { h: 1, id: '捣棒沿壁' })
  const late = {
    id: 4,
    h: 1,
    repeatStrike: true,
    fruitOnly: true,
    rodEdge: false,
  }
  assert.match(command(s, 0, late), /落点已变/)
  assert.equal(s.slots[4].zest, undefined)
  assert.deepEqual(pass(true), [3, 3, 4, 4])
  assert.equal(s.hands[1].stroke.offset, 0.033)
  assert.deepEqual(
    s.slots.slice(3, 8).map((c) => c.hits),
    [4, 4, 0, 0, 4],
  )
})
test('柠檬扫杯未获回执也只发该落点的剩余次数，搭档加茶立即停', () => {
  const { s, p, sweep } = fixture()
  s.hands[1].edge = true
  for (const i of [3, 4, 5])
    s.slots[i] = { ...cup(), lemon: true, ice: 1, juice: 2, hits: 2 }
  s.slots[4].zest = 1
  const ids = []
  for (let i = 0; i < 6; i++) {
    p.wait = 0
    if (i === 1) s.slots[5].tea = 5
    const id = sweep([3, 4, 5])
    if (id != null) ids.push(id)
  }
  assert.deepEqual(ids, [3, 3, 4])
  assert.equal(p.row.size, 0)
})

test('adjacent strikes clear both rims before crossing, including lemon offsets', () => {
  for (const [id, to] of [
    [3, 4],
    [6, 5],
    [9, 10],
  ]) {
    const row = new Map([[to, true]])
    const start = pads[id][0] - 0.033
    const end = pads[to][0] + 0.033
    let previous = 0
    for (let ms = 0; ms < 240; ms++) {
      const [x, y, z] = sweepPose(
        { id, offset: -0.033 },
        row,
        ms / 1000,
        true,
        { [to]: { zest: 1 } },
      )
      const progress = (x - start) / (end - start)
      assert.ok(progress >= previous && progress <= 1.000001)
      assert.equal(z, pads[id][1])
      if (progress > 1e-6 && progress < 0.999999) assert.ok(y > 1.29)
      previous = progress
    }
    assert.ok(previous > 0.999999)
  }
  for (const [id, to] of [
    [7, 8],
    [4, 6],
    [2, 3],
    [12, 13],
    [5, 5],
  ])
    assert.equal(
      sweepPose({ id }, new Map([[to, true]]), 0.12, false, []),
      undefined,
    )
})
