import { closingGuide } from '../../src/closing-guide.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { staffAlert } from '../../src/staff.js'
import { room, command } from '../../src/coop.js'
import { trackPlaces } from '../../src/occupancy.js'
import { blackStage } from '../../src/black-pot-state.js'

function shift() {
  const s = fresh()
  s.money = 100
  for (const id of ['请备料员', '店员备瓜']) act(s, id, 0)
  return s
}
function taken() {
  const s = shift()
  act(s, '烧水机', 0)
  act(s, '店员红壶', 0)
  for (let i = 0; i < 80 && !s.prepper.hands[0]; i++) tick(s, 0.05)
  assert.equal(s.prepper.hands[0]?.tool, '红茶包')
  assert.ok(Math.abs(s.prepper.x + 2.055) < 0.3 && s.prepper.z > 2.2)
  return restore(JSON.parse(JSON.stringify(s)))
}
test('小禾提包时交班，投包和提篮都只记一次，不自行续泡', () => {
  const s = taken()
  tick(s, 17)
  assert.equal(s.prepper.redBrews, 1)
  assert.equal(s.prepper.redLifts, 1)
  assert.equal(s.ledger.flows.红茶滤包, -200)
  assert.equal(blackStage(s), '可接茶')
  act(s, '洗红壶', 0)
  tick(s, 20)
  assert.equal(s.redStock.count, 3)
  assert.equal(blackStage(s), '空壶')
})
test('投包前撤派、停工或热水被拿走，小禾原路退包，没扣钱', () => {
  for (const id of ['店员红壶', '请备料员', '缺水']) {
    const s = taken()
    if (id === '缺水') {
      s.boiler.on = false
      s.boiler.litres = 0
    } else act(s, id, 1)
    tick(s, 5)
    assert.equal(s.redStock.count, 4, id)
    assert.equal(s.ledger.flows.红茶滤包, undefined)
    assert.equal(s.prepper.hands[0], null)
  }
})
test('没有热水或被人挡住不代扣，最后一包在小禾手里时不能再叫货', () => {
  const s = shift()
  s.redStock.count = 1
  act(s, '店员红壶', 0)
  tick(s, 3)
  assert.match(staffAlert(s, s.prepper), /热水/)
  act(s, '烧水机', 1)
  tick(s, 6, { x: -2.235, z: 2.38 })
  assert.equal(s.redStock.count, 1)
  assert.match(staffAlert(s, s.prepper), /红壶/)
  for (let i = 0; i < 80 && !s.prepper.hands[0]; i++) tick(s, 0.05)
  assert.match(act(s, '红茶包', 0), /小禾/)
  assert.equal(s.redStock.eta, null)
})
test('搭档派工要到后场，重复旧指令失效，玩家抢先提篮不记员工功劳', () => {
  const s = room(shift())
  const use = () => command(s, 1, { id: '店员红壶', h: 0 })
  assert.match(use(), /离工位太远/)
  Object.assign(s.positions[1], { x: -2, z: 2 })
  const t = trackPlaces(),
    snap = t.snapshot(s)
  use()
  assert.ok(s.prepper.redOrder)
  assert.match(
    t.changed(s, { id: '店员红壶', revision: snap.店员红壶 }),
    /状态已变/,
  )
  act(s, '烧水机', 0)
  tick(s, 6)
  tick(s, s.blackPot.ready - s.time + 0.01)
  act(s, '泡红茶', 0)
  tick(s, 10)
  assert.equal(s.prepper.redLifts, undefined)
  assert.equal(s.prepper.redBrews, 1)
  assert.equal(s.prepper.redOrder, undefined)
})

test('玩家先投包，小禾放回自己的干包，重新派工只记提篮，收班保留分工', () => {
  const s = taken()
  act(s, '红茶包', 1)
  act(s, '泡红茶', 1)
  assert.equal(s.prepper.redOrder, undefined)
  act(s, '店员红壶', 0)
  tick(s, 15)
  assert.equal(s.prepper.redBrews, undefined)
  assert.equal(s.prepper.redLifts, 1)
  assert.equal(s.ledger.flows.红茶滤包, -200)
  assert.equal(s.redStock.count, 3)
  s.book.off.melon = true
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  for (let i = 0; i < 30 && s.phase !== 'closed'; i++) {
    const [id, hint] = closingGuide(s)
    if (id) act(s, id, Number(hint.includes('右键')))
    tick(s, 1)
  }
  assert.equal(s.phase, 'closed')
  assert.equal(s.history[0].prepper.redLifts, 1)
  assert.equal(s.history[0].prepper.redBrews, undefined)
})

test('后场过道整段被占，滤篮确实泡苦，解堵后不越权洗壶', () => {
  const s = taken()
  tick(s, 5)
  tick(s, 18, { x: -2.235, z: 2.38 })
  assert.equal(blackStage(s), '泡苦')
  assert.equal(s.prepper.redOrder, undefined)
  tick(s, 2)
  assert.equal(blackStage(s), '泡苦')
  assert.equal(s.prepper.redLifts, undefined)
  assert.equal(s.redStock.count, 3)
})

test('小禾投包后撤回，剩余窗口归玩家，不能再次扣料或让员工续提', () => {
  const s = taken()
  tick(s, 1)
  assert.equal(blackStage(s), '浸泡中')
  act(s, '店员红壶', 1)
  tick(s, 12)
  assert.equal(blackStage(s), '提篮')
  act(s, '泡红茶', 0)
  assert.equal(blackStage(s), '可接茶')
  assert.equal(s.prepper.redBrews, 1)
  assert.equal(s.prepper.redLifts, undefined)
  assert.equal(s.ledger.flows.红茶滤包, -200)
  assert.equal(s.redStock.count, 3)
})
