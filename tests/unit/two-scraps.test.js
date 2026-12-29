import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { packingIntent } from '../../src/packing.js'
import { cup } from '../../src/prep.js'
import { disposalHint } from '../../src/cup-waste.js'
import { wasteTransfer } from '../../src/transfer.js'
import { missedBags } from '../../tools/waste-fixture.mjs'
import { beyondFixed } from '../../src/fixed-reach.js'

const id = '双杯回收'
const bad = () => ({ ...cup(), tea: 190, stale: true })
test('两杯一起倒，分别补签、记实物，重复按键和读档不再记损耗', () => {
  const s = missedBags()
  s.hands = [s.bays.甲位.cups.pop(), s.bays.乙位.cups.pop()]
  const drop = wasteTransfer(id, 0, s.hands[0], s.hands)
  assert.equal(drop(), undefined)
  assert.match(disposalHint(s), /空格一起回收/)
  act(s, id, 0)
  assert.deepEqual(
    drop().cups.map((c) => c.label.n),
    [4, 8],
  )
  act(s, id, 0)
  const next = restore(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(next.clean.hands, [true, true])
  assert.equal(next.ledger.wasteTea, 600)
  assert.equal(next.ledger.wasteFruit, 2)
  assert.deepEqual(
    next.printer.roll.slice(-2).map((l) => l.n),
    [4, 8],
  )
})
test('能救的杯子、有设备占用、单杯或工具，均不触发双投', () => {
  for (const other of [
    null,
    cup(),
    { ...cup(), label: { void: true }, tea: 220 },
    { tool: '捣棒' },
    { ...bad(), atBlender: true },
    { ...bad(), dose: { field: 'milk' } },
  ]) {
    const s = fresh()
    s.hands = [bad(), other]
    const before = structuredClone(s.hands)
    assert.doesNotMatch(disposalHint(s), /空格一起回收/)
    act(s, id, 0)
    assert.deepEqual(s.hands, before)
    assert.equal(s.ledger.cupWaste, undefined)
    assert.deepEqual(s.clean.hands, [false, false])
  }
})
test('二号位换杯拒绝旧动作，远处拒绝投杯，确认后只弄脏自己的手', () => {
  const s = room()
  s.partner.hands = [bad(), bad()]
  const packet = () => ({
    id,
    h: 0,
    bagIntent: packingIntent(s.partner, id, 0),
  })
  const old = packet()
  assert.match(command(s, 1, old), /离工位太远/)
  s.positions[1].x = -3.97
  s.partner.hands[1].milk = 130
  assert.match(command(s, 1, old), /有变化/)
  assert.equal(s.ledger.cupWaste, undefined)
  assert.ok(beyondFixed({ x: 0, z: 1.54 }, id, 2))
  assert.ok(!beyondFixed({ x: -3.97, z: 1.54 }, id, 2))
  const valid = packet()
  command(s, 1, valid)
  command(s, 1, valid)
  assert.equal(s.ledger.wasteTea, 380)
  assert.equal(s.ledger.wasteMilk, 130)
  assert.deepEqual(s.partner.dirty, [true, true])
  assert.deepEqual(s.clean.hands, [false, false])
})
