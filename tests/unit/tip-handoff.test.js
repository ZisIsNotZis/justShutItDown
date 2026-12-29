import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { tipStage } from '../../src/sugar-tip.js'
import { closingGuide } from '../../src/closing-guide.js'
import { tasks } from '../../src/hygiene.js'
import { command, room } from '../../src/coop.js'
const reload = (s) => restore(JSON.parse(JSON.stringify(s)))
function onBreak() {
  const s = fresh()
  for (const id of [
    '下架melon',
    '请店员',
    '接单开关',
    '接单开关',
    '取杯',
    '糖泵',
    0,
  ])
    act(s, id, 0)
  assert.equal(s.clean.tip, 'dirty')
  return s
}
function until(s, cond) {
  for (let i = 0; i < 150 && !cond(); i++) tick(s, 0.1)
  assert.ok(cond(), JSON.stringify(s.staff))
}
test('阿满送洗，消毒排水中读档，空槽可以洗手，日结不重复计数', () => {
  let s = onBreak()
  act(s, '派洗糖嘴', 0)
  assert.match(closingGuide(s)[1], /阿满/)
  until(s, () => s.staff.hands[0]?.tool === '糖嘴')
  assert.deepEqual(tasks(s), ['等阿满送洗糖嘴'])
  assert.match(act(s, '打烊', 0), /糖嘴/)
  s = reload(s)
  act(s, '请店员', 0)
  until(s, () => s.clean.tip === 'washing')
  assert.equal(tipStage(s), '冲洗中')
  assert.equal(s.ledger.staffTipLoads, 1)
  s.clean.hands[1] = true
  act(s, '清洗站', 1)
  assert.equal(s.clean.hands[1], false)
  tick(s, 1.25)
  s = reload(s)
  assert.equal(tipStage(s), '消毒中')
  assert.equal(s.ledger.tipWashes, undefined)
  tick(s, 0.51)
  assert.equal(tipStage(s), '排水中')
  assert.match(act(s, '打烊', 0), /糖嘴/)
  tick(s, 0.25)
  assert.equal(s.clean.tip, 'ready')
  act(s, '打烊', 0)
  assert.equal(s.history[0].tipWashes, 1)
  assert.equal(s.history[0].staffTipLoads, 1)
  act(s, '次日', 0)
  assert.equal(reload(s).clean.tip, 'ready')
  assert.equal(s.ledger.tipWashes, undefined)
})
test('开门、撤派、玩家先拆都终止旧任务，员工不追拆下一支', () => {
  for (const id of ['接单开关', '派洗糖嘴', '糖泵']) {
    const s = onBreak()
    act(s, '派洗糖嘴', 0)
    tick(s, 0.5)
    act(s, id, +(id === '派洗糖嘴'))
    tick(s, 5)
    assert.equal(s.staff.tipJob, undefined)
    assert.equal(s.clean.tip, id === '糖泵' ? 'held' : 'dirty')
    assert.equal(s.ledger.staffTipLoads, undefined)
    assert.equal(s.staff.hands[0], null)
  }
})
test('洗架派回装、取下净件后可撤回，排水未结束不能拿走', () => {
  let s = onBreak()
  act(s, '店员奶糖', 1)
  act(s, '派洗糖嘴', 0)
  until(s, () => s.clean.tip === 'washing')
  act(s, '派装糖嘴', 0)
  tick(s, 1.8)
  assert.ok(!s.staff.hands.some(Boolean))
  until(s, () => s.staff.hands[0]?.washed)
  act(s, '派装糖嘴', 1)
  s = reload(s)
  tick(s, 6)
  assert.equal(s.clean.tip, 'ready')
  assert.equal(s.ledger.staffTipFits, undefined)
  act(s, '派装糖嘴', 0)
  tick(s, 7)
  assert.equal(s.clean.tip, undefined)
  assert.equal(s.ledger.staffTipFits, 1)
  assert.equal(s.syrup.left, 19)
})
test('双席都要靠近净架，搭档抢先拿走后旧洗架请求不拆新装的嘴', () => {
  const s = room(onBreak())
  const use = () => command(s, 1, { id: '派洗糖嘴', h: 0 })
  Object.assign(s.positions[1], { x: -3, z: 1.6 })
  assert.match(use(), /太远/)
  Object.assign(s.positions[1], { x: 2.94, z: 1.6 })
  assert.match(use(), /拆嘴/)
  act(s, '糖泵', 0)
  act(s, '洗糖嘴', 0)
  tick(s, 2)
  act(s, '洗糖嘴', 0)
  act(s, '糖泵', 0)
  assert.match(use(), /已变/)
  assert.equal(s.staff.tipJob, undefined)
})
