import test from 'node:test'
import assert from 'node:assert/strict'
import { act, restore, tick } from '../../src/shop.js'
import { remakeShift, returned } from '../../tools/return-shift.mjs'
import { liveAccount } from '../../src/live-account.js'
import { returnQuote, showReturns } from '../../src/return-slips.js'

test('同一张签反复被退，只收一次钱、扣一次分，旧试算单不跟着补交', () => {
  let s = remakeShift()
  const live = liveAccount(s)
  s = restore(JSON.parse(JSON.stringify(s)))
  returned(s, true)
  const ticket = s.ledger.returnSlips.tickets['1-1']
  assert.equal(ticket.seconds, 16)
  assert.equal(live.returnSlips.tickets['1-1'].seconds, undefined)
  assert.equal(s.book.trust, -1)
  assert.equal(s.ledger.flows.售茶, 700)
  act(s, '打烊', 0)
  assert.match(s.history[0].quote, /同一张签/)
  assert.deepEqual(
    s.history[0].returnSlips.tickets['1-1'].reasons.map((r) => r.text),
    ['少了冰', '茶是不是少给了？'],
  )
})

test('平台只滚动二十条，退杯签保留全部次数，超时从初退算起', () => {
  const s = remakeShift()
  for (let i = 0; i < 21; i++) returned(s, true, 200)
  assert.equal(s.book.reviews.length, 20)
  const deadline = s.book.queue[0].due
  tick(s, deadline - s.time + 1)
  const t = s.ledger.returnSlips.tickets['1-1']
  assert.equal(t.seconds, Math.round(deadline - 1))
  assert.equal(t.cancelled, true)
  assert.equal(returnQuote(s.ledger), undefined)
  const rows = []
  showReturns(
    s.ledger.returnSlips,
    (_, v) => rows.push(v),
    (_, v) => rows.push(v),
  )
  assert.match(
    rows.join(' '),
    /退回 23 次.*超时未补.*少了冰 → 茶是不是少给了？ ×22/,
  )
})

test('旧档已有退单不推测前因，半途开始记账不引用整班次数', () => {
  const s = remakeShift()
  delete s.ledger.returnSlips
  returned(s, false)
  returned(s, false)
  returned(s, true)
  assert.equal(s.ledger.returnSlips.partial, true)
  assert.equal(returnQuote(s.ledger), undefined)
})
