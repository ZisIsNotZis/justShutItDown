import { moveStation } from '../../src/layout.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { act, tick, restore } from '../../src/shop.js'
import { five } from '../../tools/sim/simulate-motion.mjs'
import { compare } from '../../tools/sim/simulate-trips.mjs'
import { showService, iceTime, bagTime, newServiceLog } from '../../src/staff-cost.js'
import { liveAccount } from '../../src/live-account.js'

function read(log) {
  const rows = []
  showService(
    log,
    (_, text) => rows.push(text),
    (label, value) => rows.push(label + value),
  )
  return rows.join('\n')
}
function prep(mode) {
  const s = five()
  s.money = 500
  if (mode !== '绕行') s.ice.bin = 0
  if (mode === '断冰') s.ice.reserve = 0
  if (['错位', '开机', '关机'].includes(mode)) act(s, '台上制冰', 0)
  if (mode === '关机') act(s, '台上制冰', 0)
  if (mode === '错位') {
    moveStation(s, '加冰')
    moveStation(s, '后台')
  }
  if (mode !== '未安装') act(s, '动线屏', 0)
  act(s, '请店员', 0)
  if (mode === '提桶') act(s, '店员补冰', 0)
  return s
}
test('工牌将持杯绕行、缺冰等待、提桶和空槽取冰分开，未安装不补记', () => {
  for (const [mode, key] of [
    ['绕行', 'detour'],
    ['断冰', 'dry'],
    ['提桶', 'bucket'],
    ['空槽', 'rear'],
    ['未安装', null],
  ]) {
    const s = prep(mode)
    tick(s, 18, mode === '绕行' ? { x: 1.1, z: 1.57, yaw: 0 } : undefined)
    const log = liveAccount(s).service
    if (!key) {
      assert.equal(log, undefined)
      act(s, '动线屏', 0)
      assert.deepEqual(s.monitor.current.service, newServiceLog())
      continue
    }
    assert.deepEqual(log, s.monitor.current.service)
    assert.ok(log[key] > 0)
    assert.equal(
      log[key],
      Object.keys(newServiceLog()).reduce((sum, k) => sum + log[k], 0),
    )
    assert.equal(iceTime(log) === '0.0 秒', key === 'dry')
    if (key === 'detour') assert.match(read(log), /留条路/)
  }
})
test('动作发生时记制冰状态，换位和开关不倒改账单，半途升级旧档标续录', () => {
  for (const [mode, tip] of [
    ['开机', /已开且对齐/],
    ['关机', /定量余数/],
    ['错位', /没对准右一/],
  ]) {
    const s = prep(mode)
    tick(s, 18)
    const a = liveAccount(s)
    assert.match(read(a.service), tip)
    act(s, '台上制冰', 0)
    assert.equal(read(liveAccount(s).service), read(a.service))
    delete s.ledger.motion.service
    delete s.monitor.current.service
    const copy = restore(JSON.parse(JSON.stringify(s)))
    tick(copy, 1)
    assert.ok(copy.ledger.motion.service.partial)
    assert.ok(copy.monitor.current.service.partial)
  }
})
test('两批四杯的取袋用时按段留样，读档和日累计与当班试算一致', () => {
  const s = restore(JSON.parse(JSON.stringify(compare())))
  assert.equal(bagTime(s.monitor.reference.service), '1.8 秒')
  assert.equal(bagTime(s.monitor.current.service), '0.0 秒')
  assert.match(read(liveAccount(s).service), /取放空袋和退袋1.8 秒/)
  assert.match(read(s.ledger.motion.service), /预摆袋/)
})
