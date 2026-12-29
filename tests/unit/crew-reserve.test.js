import test from 'node:test'
import assert from 'node:assert/strict'
import { command, room } from '../../src/coop.js'
import { pearlIntent } from '../../src/pearl-source.js'
import { reserveQueue, rush, supplyQueue } from '../../tools/sim/simulate-crew.mjs'
import { crewWalk } from '../../tools/crew-walk.mjs'
import { prompt } from '../../tools/sim/simulate-pair-opening.mjs'
import { pairAdvice, pairContext } from '../../src/crew-guide.js'
import { act, tick } from '../../src/shop.js'

test('二号位先分装一勺，半空存读档仍按原锅期限出杯，不重复分装', () => {
  let s = reserveQueue()
  const end = s.kitchen.pot.end
  assert.equal(prompt(s, 1, true, true)[0], '珍珠盒')
  s.positions[1] = { x: 2, z: 2.2, yaw: Math.PI }
  const move = { id: '珍珠盒', h: 0, pearlBatch: pearlIntent(s, '珍珠盒') }
  assert.match(command(s, 1, move), /一勺到盒/)
  s = room(JSON.parse(JSON.stringify(s)))
  tick(s, 0.5, undefined, true)
  assert.match(command(s, 1, move), /核对/)
  assert.equal(s.kitchen.tray.end, end)
  assert.equal(s.kitchen.tray.left, 1)
  assert.equal(s.partner.hands[0], null)
  const { log } = rush({ startState: s, walk: crewWalk(), pace: [0.45, 0.45] })
  assert.equal(s.served, 4)
  assert.equal(s.kitchen.pot.left, 2)
  assert.equal(s.kitchen.tray.left, 0)
  assert.equal(s.ledger.wastePearls || 0, 0)
  assert.equal(log.filter((x) => x[2] === '珍珠盒').length, 1)
})

test('后档不混批、不倒新锅、不反复切换份量', () => {
  const s = reserveQueue()
  s.positions[0] = { x: 1.75, z: 2.1, yaw: Math.PI }
  s.kitchen.tray = { stage: 'ready', left: 1, end: s.time - 30 }
  s.kitchen.pot.end = s.time - 232
  assert.equal(prompt(s, 1, true, true)[0], null)
  for (const id of ['清锅', '洗珍珠盒']) {
    const pearlBatch = pearlIntent(s, id)
    const source = id === '清锅' ? s.kitchen.pot : s.kitchen.tray
    source.end = s.time - 10
    assert.match(command(s, 0, { id, h: 0, pearlBatch }), /核对/)
    assert.equal(source.left, 1)
  }
  act(s, '清锅', 0)
  const change = {
    id: '珍珠份量',
    h: 0,
    pearlBatch: pearlIntent(s, '珍珠份量'),
  }
  command(s, 0, change)
  assert.match(command(s, 0, change), /核对/)
  assert.ok(s.halfPot)
})

test('等预订签出纸时先叫干珠，签已印或暂缓就留在前台', () => {
  const s = supplyQueue()
  const [head, next] = s.book.queue
  Object.assign(head, { qty: 4, left: 4, pickupAt: s.time + 50 })
  next.pickupAt = s.time + 90
  s.dairy.shelf = [{ through: 3 }]
  const label = s.printer.roll.find((l) => l.id === head.id)
  label.at = s.time + 10
  const get = (early = true) =>
    pairAdvice(s, pairContext(s, 1, true, early), ['标签机', '等纸签印好'])[0]
  assert.equal(get(), '订干珠')
  assert.equal(get(false), '标签机')
  label.at = s.time
  assert.equal(get(), '标签机')
})

test('散单接茶时不把寄放的团单杯搬回去，手里有废杯也要让搬箱的人转身', () => {
  const s = supplyQueue()
  const pair = pairContext(s, 0, true)
  s.partner.hands[0] = { label: s.printer.roll[0], tea: 0 }
  s.slots[0] = { label: s.printer.roll[1], tea: 0 }
  assert.equal(pairAdvice(s, pair, [0, '取回'])[0], null)
  s.partner.hands[0].tea = 330
  assert.equal(pairAdvice(s, pair, [0, '取回'])[0], 0)
  s.hands[0] = s.slots[0]
  s.slots[0] = null
  s.hands[0].label.void = true
  s.partner.hands = [{ tool: '瓜箱' }, { tool: '托箱' }]
  s.positions[0].x = -3.3
  assert.match(
    pairAdvice(s, { ...pair, group: true }, ['倒掉', '回收'])[1],
    /让出后门/,
  )
})
