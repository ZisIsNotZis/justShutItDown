import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deliveredShop } from '../../src/shop.js'
import { describePractice, practiceLog } from '../../src/practice-log.js'

test('开早中途试做从暂停点计时，交杯后继续接单不改变首次交付', () => {
  const s = deliveredShop()
  s.time = 9
  const log = practiceLog(s, structuredClone(s))
  s.ledger.opened = 12
  s.time = 21
  s.served = 2
  log.sample()
  s.time = 55
  s.served = 5
  assert.deepEqual(log.read().first, { count: 2, total: 12, opening: 3 })
  assert.match(describePractice(log.read()), /开门前 3.0 秒，开门后 9.0 秒/)
  s.day++
  assert.equal(
    describePractice(log.read(), { first: { count: 2, total: 1 } }),
    '',
  )
})

test('营业中练习只计新洒漏、退杯和取消，滚动评价丢失不扣减次数', () => {
  const s = deliveredShop()
  Object.assign(s, { phase: 'service', time: 30, served: 5 })
  Object.assign(s.ledger, {
    opened: 12,
    spilled: 31.9,
    missed: 2,
    reputation: { 退杯: 4 },
  })
  const old = { kind: '退杯', guest: '甲', reason: '冰多了' }
  s.book.reviews.push(old)
  const log = practiceLog(s, structuredClone(s))
  old.outcome = '重做'
  assert.equal(describePractice(log.read()), '')
  Object.assign(s, { time: 36, served: 6 })
  s.ledger.spilled += 3.1
  s.ledger.missed += 5
  s.ledger.reputation.退杯++
  s.book.reviews.unshift(
    { kind: '好评', guest: '乙', reason: '好喝' },
    { kind: '退杯', guest: '丙', reason: '少了珍珠' },
  )
  const line = describePractice(log.read())
  assert.match(line, /用时 6.0 秒/)
  assert.match(line, /洒了 4 ml · 退杯 1 次 · 取消 5 杯/)
  assert.match(line, /丙「少了珍珠」/)
  assert.doesNotMatch(line, /冰多了|开门前|好喝/)
  s.book.reviews = []
  assert.equal(log.read().returns, 1)
})
