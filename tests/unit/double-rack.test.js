import test from 'node:test'
import assert from 'node:assert/strict'
import { room, command } from '../../src/coop.js'
import { transfer } from '../../src/transfer.js'
import { transfers } from '../../src/transfer-view.js'
test('双抽杯检查双手、距离、搬台与旧位置，重复请求只收两只杯材', () => {
  const s = room()
  const take = () => command(s, 1, { id: '双抽杯', h: 0, station: '左二' })
  s.positions[1].x = 2
  assert.match(take(), /太远/)
  s.positions[1].x = -1.78
  s.moving = '取杯'
  s.mover = 0
  assert.match(take(), /搬台/)
  s.moving = null
  s.offsets = { 取杯: 4 }
  assert.match(take(), /挪过/)
  s.offsets = {}
  s.partner.hands[1] = { tool: '抹布' }
  assert.match(take(), /双手/)
  s.partner.hands[1] = null
  s.partner.dirty[1] = true
  assert.match(take(), /洗手/)
  assert.equal(s.ledger.flows.杯材, undefined)
  s.partner.dirty[1] = false
  assert.match(take(), /各一杯/)
  take()
  assert.equal(s.ledger.flows.杯材, -60)
  assert.ok(s.partner.hands.every(Boolean))
  assert.notEqual(...s.partner.hands)
  const view = transfers()
  view.start(transfer('双抽杯', 0, null, s.partner.hands[0]))
  const step = (dt) => view.advance(s.partner, dt, [])
  assert.ok(step(0.06)[1].t < 0)
  assert.ok(step(0.08)[1].t > 0)
  assert.deepEqual(step(0.2), [null, null])
})
