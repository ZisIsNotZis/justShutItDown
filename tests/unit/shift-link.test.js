import test from 'node:test'
import assert from 'node:assert/strict'
import { shiftLink } from '../../src/shift-link.js'

test('主机回传新位置时覆盖中间帧，旧确认不替后面的操作解围', () => {
  const link = shiftLink()
  link.sent(7, 0)
  link.sent(8, 50)
  link.sent(10, 100)
  link.received(9)
  link.received(8)
  assert.equal(link.status(549), '')
  assert.equal(link.status(550), 'slow')
  link.received(10)
  assert.equal(link.status(950), 'slow')
  assert.equal(link.status(1350), '')
})

test('收得到画面却没有新位置确认，三秒停止，重上工不带旧等待', () => {
  const link = shiftLink()
  for (let i = 0; i < 60; i++) {
    link.sent(i + 2, i * 50)
    link.received(1)
    assert.notEqual(link.status(i * 50), 'lost')
  }
  assert.equal(link.status(3000), 'lost')
  link.reset()
  assert.equal(link.status(10000), '')
  link.sent(62, 10000)
  link.received(62)
  assert.equal(link.status(16000), '')
})

test('同一帧后发不同工位，只提醒等了足够久的那一下，休息后清空', () => {
  const link = shiftLink()
  link.sent(1, 0)
  link.sent(2, 40, '订三箱', 0)
  link.sent(3, 150, '茶阀', 1)
  assert.equal(link.pending(489), '')
  assert.match(link.pending(490), /左手订三箱瓜/)
  assert.equal(link.pending(490, '茶阀'), '')
  assert.match(link.pending(600, '茶阀'), /右手茶阀/)
  link.received(2)
  assert.equal(link.pending(600, '订三箱'), '')
  assert.match(link.pending(600), /右手茶阀/)
  link.reset()
  assert.equal(link.pending(9999), '')
})
