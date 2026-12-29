import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { tankStage } from '../../src/brew.js'
import { readyReserve } from '../../src/reserve.js'
import { tasks } from '../../src/hygiene.js'

function expired() {
  const s = fresh()
  s.money = 200
  act(s, '备茶桶', 0)
  Object.assign(s.boiler, { on: true, litres: 5 })
  Object.assign(s, { tea: 100, teaDate: 0 })
  return s
}

test('两桶过期各走洗消再泡足八秒，读档不重扣材料，换茶不刷新旧批', () => {
  let s = expired()
  Object.assign(s.reserve, { tea: 200, teaDate: 0, autoLift: true })
  for (const id of ['泡茶', '备茶桶']) {
    act(s, '小茶包', 0)
    assert.match(act(s, id, 0), /桶壁冲洗/)
  }
  assert.equal(s.boiler.litres, 3)
  tick(s, 1.25)
  s = restore(JSON.parse(JSON.stringify(s)))
  assert.match(act(s, '茶阀', 0), /桶阀消毒/)
  assert.equal(tankStage(s.reserve, s.time), '桶阀消毒')
  tick(s, 1.5)
  assert.equal(tankStage(s, s.time), '废水排空')
  tick(s, 0.25)
  assert.equal(s.brew, 8)
  assert.equal(s.reserve.brew, 8)
  tick(s, 8)
  assert.equal(s.steepedAt, 11)
  assert.equal(s.reserve.tea, 1000)
  assert.equal(s.ledger.wasteTea, 300)
  assert.equal(s.ledger.reserveWashes, 1)
  assert.equal(s.ledger.mainWashes, 1)
})

test('下放先等主桶排净，临期不放，洗消时不能提前开感应阀或打烊', () => {
  for (const split of [false, true]) {
    let s = expired()
    Object.assign(s.reserve, { tea: 1500, teaDate: 4.5 })
    assert.ok(!readyReserve(s))
    s.reserve.teaDate = 5
    assert.ok(readyReserve(s))
    assert.match(act(s, '备茶下放', 0), /桶壁冲洗/)
    if (split) {
      tick(s, 2)
      s = restore(JSON.parse(JSON.stringify(s)))
      assert.equal(s.reserve.tea, 1500)
      assert.ok(tasks(s).some(x => x.includes('主桶洗消')))
      s.sensor = true
      assert.match(act(s, '茶阀', 0), /消毒/)
      assert.equal(s.open, false)
      tick(s, 1.5)
    } else tick(s, 3.5)
    assert.equal(s.tea, 500)
    assert.equal(s.reserve.tea, 1000)
    assert.equal(s.teaDate, 5)
    assert.equal(s.ledger.wasteTea, 100)
    assert.equal(s.ledger.mainWashes, 1)
  }
})

test('零秒到期读档不续期，排干后预投与空桶自补都不能跳过洗消', () => {
  for (const feed of [false, true]) {
    const s = restore(JSON.parse(JSON.stringify(expired())))
    assert.equal(s.teaDate, 0)
    if (feed) {
      Object.assign(s.reserve, { tea: 1000, teaDate: 60 })
      s.autoFeed = true
    } else {
      s.autoLift = true
      s.loader = { packet: { tool: '茶包', litres: 1 } }
    }
    act(s, '排茶', 0, 0.1)
    tick(s, 2.9)
    assert.equal(s.tea, 0)
    assert.equal(s.ledger.mainWashes, 1)
    if (feed) assert.equal(s.reserve.tea, 1000)
    else assert.ok(s.brew > 8)
    tick(s, feed ? 1.2 : 8.2)
    assert.equal(s.tea, 1000)
    assert.equal(s.ledger.wasteTea, 100)
    assert.equal(s.ledger.mainWashes, 1)
  }
})
