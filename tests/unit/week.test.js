import test from 'node:test'
import assert from 'node:assert/strict'
import { career } from '../../tools/sim/simulate-career.mjs'
import { act, restore } from '../../src/shop.js'
import { week } from '../../src/week.js'
test('开店七天，奖金和设备不混入经营，收工余茶不重复算', () => {
  const { s } = career()
  const { current: d, previous } = week(s.history)
  assert.equal(previous, undefined)
  assert.equal(d.cups, 238)
  assert.equal(d.net, 125280)
  assert.equal(d.flows.售茶, 166600)
  assert.equal(d.flows.设备, -5000)
  assert.equal(d.flows.赌约奖金, 18200)
  assert.equal(d.wasteTea, 3600)
  assert.equal(d.closingTea, 3600)
  assert.equal(d.wasteFruit, 12)
  assert.equal(week(s.history, 6).current.net, -778)
  assert.equal(week(s.history, 7), undefined)
})
test('未营业日照付租金，逐项变动能还原经营差额，旧档或缺天不做跨周比较', () => {
  const { s } = career()
  for (let i = 0; i < 7; i++) {
    act(s, '次日', 0)
    act(s, '打烊', 0)
  }
  const history = restore(JSON.parse(JSON.stringify(s))).history
  const { previous, current, changes } = week(history)
  assert.equal(current.net, -5600)
  assert.equal(current.cups, 0)
  assert.equal(previous.net, 125280)
  assert.equal(
    changes.reduce((n, c) => n + c.delta, 0),
    current.net - previous.net,
  )
  assert.deepEqual(changes.slice(0, 2), [
    { name: '售茶', delta: -166600 },
    { name: '订瓜', delta: 19200 },
  ])
  assert.equal(week(history, 1).previous, undefined)
  history[8].legacy = true
  assert.equal(week(history).previous, undefined)
  history[8].legacy = false
  history[7].day--
  assert.equal(week(history).previous, undefined)
})
