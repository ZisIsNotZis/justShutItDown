import test from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore, fresh } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { closingGuide } from '../../src/closing-guide.js'
import { tasks } from '../../src/hygiene.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function pour() {
  const s = fresh()
  s.tea = 3000
  act(s, '取杯', 0)
  act(s, 1, 0)
  act(s, '茶阀', 1)
  return s
}
test('茶先装杯，再积在阀下，最后流到地面，帧长和刷新不改损耗', () => {
  for (const dt of [25, 0.05, 0.017]) {
    let s = pour()
    for (let t = 0; t < 25 - 1e-9; t += dt) tick(s, Math.min(dt, 25 - t))
    s = reload(s)
    const parts = [s.slots[1].tea, s.spill, s.clean.floorTea, s.tea]
    assert.deepEqual(parts.map(Math.round), [500, 450, 1050, 1000])
    assert.ok(Math.abs(parts.reduce((a, b) => a + b) - 3000) < 1e-6)
    assert.ok(Math.abs(s.ledger.spilled - 1500) < 1e-6)
    act(s, '茶阀', 0)
    act(s, '抹布', 0)
    act(s, 1, 0)
    act(s, '茶阀', 1)
    tick(s, 1)
    assert.equal(s.spill, 380)
    assert.ok(Math.abs(s.clean.floorTea - 1050) < 1e-6)
  }
})
test('旧档台面余茶仅分流一次，原有损耗不重计', () => {
  const s = fresh()
  s.spill = 1990
  s.ledger.spilled = 2120
  const r = reload(reload(s))
  assert.deepEqual(
    [r.spill, r.clean.floorTea, r.ledger.spilled],
    [450, 1540, 2120],
  )
})
test('两人共用一把拖把，台面和地面分开清，归桶洗手后才收工', () => {
  let s = room(fresh())
  s.clean.floorTea = 1350
  s.ledger.spilled = 1350
  assert.equal(closingGuide(s)[0], '拖把')
  command(s, 1, { id: '拖把', h: 1 })
  act(s, '拖把', 0)
  assert.equal(s.hands[0], null)
  act(s, '抹布', 0)
  act(s, '地面积茶', 0)
  assert.equal(s.clean.floorTea, 1350)
  act(s, '抹布', 0)
  for (let i = 0; i < 8; i++) command(s, 1, { id: '地面积茶', h: 1 })
  s = reload(s)
  assert.equal(s.clean.floorTea, 150)
  assert.equal(s.partner.hands[1].ml, 1200)
  command(s, 1, { id: '清洗站', h: 1 })
  assert.equal(s.partner.hands[1].ml, 1200)
  command(s, 1, { id: '拖把', h: 1 })
  act(s, '拖把', 0)
  assert.equal(closingGuide(s)[0], '地面积茶')
  act(s, '地面积茶', 0)
  assert.equal(closingGuide(s)[0], '拖把')
  assert.ok(tasks(s).includes('拖把归桶'))
  act(s, '拖把', 0)
  assert.ok(tasks(s).includes('洗手'))
  act(s, '清洗站', 0)
  command(s, 1, { id: '清洗站', h: 1 })
  assert.deepEqual(tasks(s), [])
  assert.equal(s.ledger.spilled, 1350)
})

test('两阀各留一盘，余量汇合；拖去一部分再读档，两处来茶都只记一次', () => {
  for (const step of [10, 0.1, 0.013]) {
    let s = fresh()
    s.tea = 3000
    act(s, '大口阀', 0)
    act(s, '大口阀', 0)
    for (let t = 0; t < 9.6 - 1e-8; t += step) tick(s, Math.min(step, 9.6 - t))
    assert.equal(closingGuide(s)[0], '大口阀')
    act(s, '大口阀', 0)
    act(s, '茶阀', 0)
    tick(s, 8)
    s = reload(s)
    const parts = [
      s.jug.dock.tea,
      s.clean.jugSpill,
      s.spill,
      s.clean.floorTea,
      s.tea,
    ]
    assert.deepEqual(parts.map(Math.round), [1500, 300, 450, 750, 0])
    assert.ok(Math.abs(parts.reduce((a, b) => a + b) - 3000) < 1e-6)
    assert.ok(Math.abs(s.ledger.floorTea - 750) < 1e-6)
    assert.ok(Math.abs(s.ledger.spilled - 1500) < 1e-6)
    act(s, '拖把', 0)
    act(s, '地面积茶', 0)
    s = reload(s)
    assert.ok(Math.abs(s.clean.jugFloor - 440) < 1e-6)
    for (let i = 0; i < 3; i++) act(s, '地面积茶', 0)
    assert.equal(s.clean.floorTea, 0)
    assert.equal(s.clean.jugFloor, undefined)
    assert.ok(Math.abs(s.hands[0].ml - 750) < 1e-6)
  }
})
test('旧壶座大量积茶转入过道，和旧地面合并不回填历史账', () => {
  const s = fresh()
  s.clean.jugSpill = 1100
  s.clean.floorTea = 300
  s.ledger.floorTea = 300
  s.ledger.spilled = 1850
  const r = reload(reload(s))
  assert.equal(r.clean.jugSpill, 300)
  assert.equal(r.clean.floorTea, 1100)
  assert.equal(r.clean.jugFloor, 800)
  assert.deepEqual(r.ledger, s.ledger)
})
