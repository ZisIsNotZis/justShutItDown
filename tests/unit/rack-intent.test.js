import test from 'node:test'
import assert from 'node:assert/strict'
import { command, room } from '../../src/coop.js'
import { rackIntent } from '../../src/rack-intent.js'

function setup(id) {
  const s = room()
  s.positions[0].x = ['瓜盆', '捣棒'].includes(id) ? -1.3 : 1.6
  s.money = 1000
  s.melon = 5
  s.fruitDates = [50, 51, 52, 53, 54]
  s.kitchen.tray = { stage: 'ready', end: 80, left: 3 }
  return { s, packet: () => ({ id, h: 0, rackPass: rackIntent(s, id, 0) }) }
}

for (const id of ['瓜盆', '捣棒', '冰斗', '封杯', '定量奶壶', '端珠盒']) {
  test(id + '连取连还不反转，不重复购买、扣料或换勺', () => {
    const { s, packet } = setup(id)
    for (const taking of [true, false]) {
      const click = packet()
      command(s, 0, click)
      assert.equal(!!s.hands[0], taking)
      const snapshot = structuredClone(s)
      assert.match(command(s, 0, click), /手里有变化/)
      assert.deepEqual(s, snapshot)
    }
  })
}

test('空斗归挂请求迟到时不丢刚装好的四格冰，重新挂回只弃一次', () => {
  const { s, packet } = setup('冰斗')
  command(s, 0, packet())
  const old = packet()
  command(s, 0, { id: '加冰', h: 0 })
  assert.equal(s.hands[0].count, 4)
  assert.match(command(s, 0, old), /手里有变化/)
  assert.equal(s.ledger.wasteIce ?? 0, 0)
  const fresh = packet()
  command(s, 0, fresh)
  command(s, 0, fresh)
  assert.equal(s.ledger.wasteIce, 4)
  assert.equal(s.hands[0], null)
})

test('原想取勺，网络延迟到瓜过期，不替店主清瓜', () => {
  const { s, packet } = setup('加瓜')
  s.positions[0].x = -2
  s.clean.scoop = 'dirty'
  const lift = packet()
  s.time = 50
  assert.match(command(s, 0, lift), /手里有变化/)
  assert.equal(s.melon, 5)
  command(s, 0, packet())
  assert.equal(s.melon, 4)
})
