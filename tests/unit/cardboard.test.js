import test from 'node:test'
import assert from 'node:assert/strict'
import { openingShop, act, restore } from '../../src/shop.js'
import { tasks } from '../../src/hygiene.js'
import { command, room } from '../../src/coop.js'
import { rackLimit } from '../../src/cardboard.js'
import { closingGuide } from '../../src/closing-guide.js'
test('空箱只在入筐后产生，退货不留纸，纸板满时能退回整箱', () => {
  const s = openingShop(1)
  act(s, '收货', 0)
  act(s, '收货', 0)
  assert.equal(s.supply.flats, undefined)
  s.supply.flats = rackLimit
  act(s, '收货', 0)
  assert.match(act(s, '入筐', 0), /纸板架满/)
  assert.equal(s.supply.stock, 0)
  act(s, '收货', 0)
  act(s, '旧纸板', 1)
  assert.equal(s.hands[1].count, 10)
  act(s, '收货', 1)
  act(s, '收货', 0)
  act(s, '入筐', 0)
  assert.equal(s.supply.flats, rackLimit - 9)
  assert.equal(s.supply.stock, 2)
  assert.equal(s.ledger.flows['纸板回收'], 200)
})
test('两席同拿最后一捆，跨存档只结一次，脏手归实际搬运者', () => {
  let s = room(openingShop(2))
  act(s, '收货', 0)
  act(s, '入筐', 0)
  command(s, 1, { id: '旧纸板', h: 1 })
  act(s, '旧纸板', 0)
  assert.equal(s.hands[0], null)
  assert.ok(tasks(s).includes('纸板送后门或归架'))
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.equal(s.supply.flats, 0)
  const before = s.money
  command(s, 1, { id: '收货', h: 1 })
  command(s, 1, { id: '收货', h: 1 })
  assert.equal(s.money, before + 0.2)
  assert.equal(s.partner.dirty[1], true)
  assert.equal(s.clean.hands[0], false)
  assert.ok(!tasks(s).includes('纸板送后门或归架'))
})
test('纸板可原捆放回，不产生收入，未清空的架子跨日保留', () => {
  const s = openingShop(3)
  act(s, '收货', 0)
  act(s, '入筐', 0)
  act(s, '旧纸板', 1)
  assert.equal(closingGuide(s)[0], '收货')
  act(s, '旧纸板', 1)
  assert.equal(s.ledger.flows['纸板回收'], undefined)
  s.phase = 'closed'
  act(s, '次日', 0)
  assert.equal(s.supply.flats, 1)
})
