import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { character, reaction } from '../../src/guest-portrait.js'

test('窗口变更、答复、催单与重做反映各自事件，骑手不套用收货人形象', () => {
  const o = { guest: '行政小叶', admin: true }
  assert.equal(character(o), 'admin')
  assert.equal(character({ ...o, riderAt: 0 }), 'rider')
  assert.equal(reaction(o), 'wait')
  assert.equal(reaction(o, false, false, true), 'ask')
  o.colleague = true
  assert.equal(reaction(o), 'smile')
  assert.equal(reaction(o, false, true), 'upset')
  assert.equal(reaction(o, true, true), 'call')
  o.rejected = true
  assert.equal(reaction(o), 'upset')
  const named = ['小区保安', '一中小周', '楼上会计', '跑团老秦'].map((guest) =>
    character({ guest }),
  )
  assert.equal(new Set(named).size, 4)
})

test('相同手递，准时、赶时间、看见飞虫的离店反应跨读档保持，仍然只交一杯', () => {
  for (const [time, flies] of [
    [5, false],
    [136, false],
    [5, true],
  ]) {
    const s = fresh()
    act(s, '接单开关', 0)
    tick(s, 1)
    act(s, '接单开关', 0)
    tick(s, time - 1)
    if (flies) s.book.queue[0].sawFlies = true
    s.hands[0] = {
      tea: 300,
      ice: true,
      fruit: true,
      hits: 4,
      lid: true,
      until: 210,
    }
    act(s, '标签机', 0)
    act(s, '窗口', 0)
    const saved = restore(JSON.parse(JSON.stringify(s)))
    const d = saved.book.departures[0]
    assert.equal(character(d), 'admin')
    assert.equal(!!d.unhappy, flies || time > 135)
    assert.match(d.reply, flies ? /飞虫/ : time > 135 ? /赶时间/ : /明早/)
    assert.equal(saved.served, 1)
    assert.equal(saved.ledger.flows.售茶, 700)
  }
})
