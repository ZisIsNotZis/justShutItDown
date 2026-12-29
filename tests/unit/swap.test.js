import { fullTray } from '../../tools/sim/simulate-swap.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { command, room } from '../../src/coop.js'
import { cutterCycle, storedPortions, trayOut } from '../../src/melon.js'
import { guide } from '../../src/guide.js'
import test from 'node:test'
import assert from 'node:assert/strict'
test('同一台机器，端盒停刀，空盆交换留出下一颗的空间，重载后两批分别到期', () => {
  const s = fullTray()
  const t = structuredClone(s)
  const dates = [...s.prep.catchDates]
  const until = s.prep.board.until
  act(t, '接瓜盒', 0)
  act(s, '瓜盆', 0)
  act(s, '接瓜盒', 0)
  assert.equal(trayOut(s), false)
  assert.equal(storedPortions(s), 5)
  tick(s, cutterCycle - 0.01)
  assert.equal(s.prep.catchDates.length, 0)
  const u = restore(JSON.parse(JSON.stringify(s)))
  tick(u, 2)
  tick(t, 2 + cutterCycle - 0.01)
  assert.equal(t.prep.board.cuts, 2)
  assert.equal(storedPortions(t), 5)
  assert.equal(storedPortions(u), 10)
  assert.deepEqual(u.prep.catchDates, Array(5).fill(until))
  assert.deepEqual(u.hands[0].dates, dates)
  assert.match(act(u, '接瓜盒', 0), /余瓜/)
  act(u, '加瓜', 0)
  act(u, '接瓜盒', 0)
  assert.deepEqual(u.fruitDates, dates)
  assert.deepEqual(u.hands[0].dates, Array(5).fill(until))
  tick(u, dates[0] - u.time + 0.01)
  act(u, '加瓜', 1)
  assert.equal(u.ledger.wasteFruit, 5)
  assert.equal(storedPortions(u), 5)
})
test('搭档端走盒后换盆失败，归盒后只能近身换一次，远程和脏手不动库存', () => {
  const s = room(fullTray())
  const peer = (id) => command(s, 1, { id, h: 1 })
  peer('瓜盆')
  assert.match(peer('接瓜盒'), /太远/)
  s.positions[1].x = -2.2
  act(s, '接瓜盒', 0)
  assert.match(peer('接瓜盒'), /端走/)
  act(s, '接瓜盒', 0)
  s.partner.dirty[1] = true
  assert.match(peer('接瓜盒'), /洗手/)
  s.partner.dirty[1] = false
  assert.match(peer('接瓜盒'), /换出/)
  assert.match(peer('接瓜盒'), /余瓜/)
  assert.equal(s.partner.hands[1].count, 5)
  assert.equal(storedPortions(s), 5)
})
test('到期瓜不能换走，空手清理只扣一次', () => {
  const s = fullTray()
  act(s, '瓜盆', 1)
  tick(s, 250)
  assert.match(act(s, '接瓜盒', 1), /到期/)
  assert.equal(s.hands[1].count, 0)
  act(s, '接瓜盒', 0)
  act(s, '接瓜盒', 0)
  assert.equal(s.ledger.wasteFruit, 5)
})
test('缺瓜时跟单认得手里的空盆，换好后指向搬远的加瓜台', () => {
  const s = fullTray()
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  act(s, '瓜盆', 1)
  assert.equal(guide(s)[0], '接瓜盒')
  act(s, '接瓜盒', 1)
  assert.equal(guide(s)[0], '加瓜')
})
