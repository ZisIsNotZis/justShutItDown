import test from 'node:test'
import assert from 'node:assert/strict'
import { closeReply } from '../../src/close-call.js'
import { career } from '../../tools/sim/simulate-career.mjs'
import { visit } from '../../tools/sim/simulate-neighborhood.mjs'
import { fresh, act } from '../../src/shop.js'
import { post } from '../../src/day.js'

test('连麦核算分开设备、房租和经营净额，重复切换不改账', () => {
  const s = fresh()
  post(s, '设备', -1600)
  act(s, '打烊', 0)
  const before = JSON.stringify(s)
  assert.match(
    closeReply(s, 2)[1],
    /设备另花了 ¥16.00。经营支出里，房租占得最多，¥8.00/,
  )
  assert.equal(closeReply(s, 2)[2], '经营现金少了 ¥8.00')
  assert.match(closeReply(s, 3)[1], /还差 3 杯、净现金再多 ¥8.01/)
  assert.equal(JSON.stringify(s), before)
})
test('三班损耗、百杯认输、回访和挂匾各看当时的承诺', () => {
  const { s } = career()
  assert.match(s.history[4].quote, /三晚，倒了 12 份瓜/)
  assert.match(closeReply(s, 1)[1], /认输/)
  assert.match(closeReply(s, 2)[1], /我给的 ¥100.00/)
  assert.match(closeReply(s, 3)[1], /连续两天/)
  assert.match(closeReply(visit(), 3)[1], /一笔一画/)
})
