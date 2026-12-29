import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
  existsSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { claimShop } from '../../src/coop-lock.js'
import { parseRoom } from '../../src/coop-store.js'
import { room } from '../../src/coop.js'
import { pair } from '../../tools/mixed-sugar.mjs'
import { operate, tick } from '../../src/shop.js'
import { packSave, unpackSave } from '../../src/saves.js'
import { copyShift } from '../../src/shift-copy.js'
import { newWalk } from '../../src/bands.js'

function files(t) {
  const dir = mkdtempSync(join(tmpdir(), 'shift-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return ['起点', '双人', '回店', '再合班'].map((name) =>
    join(dir, name + '.json'),
  )
}
const read = (f) => readFileSync(f, 'utf8')
test('奶糖出料中带双手和混单往返，回店后剩余动作只扣一次，手环分席', (t) => {
  const [from, shared, to, again] = files(t)
  const s = pair()
  s.kitchen.milk = 780
  s.kitchen.milkUntil = 150
  s.hands[1].pearls = 1
  for (const c of s.hands) Object.assign(c, { tea: 220, until: 120 })
  s.bands = [{ current: newWalk(s.day) }]
  operate(s, '双杯量奶', 0)
  tick(s, 0.1)
  operate(s, '双杯读糖', 0)
  tick(s, 0.7)
  s.dosePose = { x: 0.86, z: 1.54, yaw: Math.PI, pitch: -0.2 }
  assert.equal(s.hands[1].dose.field, 'sugar')
  writeFileSync(from, packSave(s))
  copyShift({ 'to-coop': from, out: shared })
  const both = parseRoom(read(shared))
  assert.equal(both.bands.length, 2)
  both.bands[1].current.metres = 10
  assert.equal(both.positions[0].x, 0.86)
  assert.deepEqual(both.book.queue, s.book.queue)
  assert.deepEqual(both.hands, s.hands)
  assert.equal(read(from), packSave(s))
  writeFileSync(shared, JSON.stringify(both))
  copyShift({ 'to-solo': shared, out: to })
  const back = unpackSave(read(to))
  assert.deepEqual(back.dosePose, s.dosePose)
  assert.equal(back.bands.length, 1)
  assert.equal(back.time, s.time)
  copyShift({ 'to-coop': to, out: again })
  assert.equal(parseRoom(read(again)).bands[1].current.metres, 10)
  for (const w of [back, s]) tick(w, 1.2)
  assert.deepEqual(back.hands, s.hands)
  assert.deepEqual(back.ledger.flows, s.ledger.flows)
  assert.equal(back.syrup.left, 17)
  assert.equal(back.kitchen.milk, 520)
})
test('不拿走搭档双手或污染，不覆盖主备，不读营业主机，不吞掉搬台', (t) => {
  const [from, shared, to] = files(t)
  const world = room(pair())
  const run = () => copyShift({ 'to-solo': shared, out: to })
  for (const [key, value] of [
    ['hands', world.hands[0]],
    ['dirty', true],
  ]) {
    world.partner[key][0] = value
    const raw = JSON.stringify(world)
    writeFileSync(shared, raw)
    assert.throws(run, /二号位/)
    assert.equal(read(shared), raw)
    assert.equal(existsSync(to), false)
    world.partner[key][0] = key === 'dirty' ? false : null
  }
  writeFileSync(shared, JSON.stringify(world))
  const release = claimShop(shared)
  try {
    assert.throws(run, /已有主机/)
  } finally {
    release()
  }
  writeFileSync(to + '.bak', 'old')
  assert.throws(run, /另取/)
  assert.equal(read(to + '.bak'), 'old')
  writeFileSync(to, 'source')
  assert.throws(run, /另取/)
  assert.equal(read(to), 'source')
  writeFileSync(shared, JSON.stringify({ ...world, moving: '取杯' }))
  assert.throws(() => copyShift({ 'to-solo': shared, out: from }), /放回台面/)
  assert.equal(existsSync(from), false)
})
