import { command, room } from '../../src/coop.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, act, tick } from '../../src/shop.js'
import { packSave, unpackSave } from '../../src/saves.js'
import { tasks } from '../../src/hygiene.js'
function evening() {
  const s = fresh()
  act(s, '请备料员', 0)
  act(s, '店员清皮', 0)
  s.phase = 'service'
  s.book.accepting = false
  s.clean.bench = 6
  return s
}
function start(s) {
  for (let i = 0; i < 200 && !s.prepper.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.prepper.hands[0]?.tool, '抹布')
}
test('同一块布，隔夜结算前擦完七类污渍，换布读档不重复计', () => {
  let s = evening()
  Object.assign(s.clean, {
    board: 6,
    sensorSmear: 1,
    jugSpill: 160,
    pearls: { 4: 2 },
    splashes: { 8: { ml: 200 } },
  })
  s.spill = 151
  start(s)
  assert.ok(tasks(s).includes('等小禾擦台还布'))
  assert.match(act(s, '抹布', 1), /小禾/)
  assert.equal(s.hands[1], null)
  for (let i = 0; i < 400 && s.prepper.task !== '换抹布'; i++) tick(s, 0.1)
  assert.equal(s.clean.cloth, 12)
  s = unpackSave(packSave(s))
  tick(s, 45)
  assert.equal(s.prepper.wipes, 21)
  assert.equal(s.clean.cloth, 0)
  assert.equal(s.prepper.hands[0], null)
  assert.equal(
    s.spill +
      s.clean.board +
      s.clean.bench +
      s.clean.sensorSmear +
      s.clean.jugSpill,
    0,
  )
  assert.deepEqual(s.clean.pearls, {})
  assert.deepEqual(s.clean.splashes, {})
})
test('两人任一人拿布小禾不取，杯下不擦，腾位后补擦', () => {
  const s = evening()
  s.clean.pearls = { 8: 1 }
  s.slots[8] = { tea: 0 }
  act(s, '抹布', 0)
  tick(s, 12)
  assert.equal(s.prepper.wipes, undefined)
  s.partner = { hands: [s.hands[0], null], dirty: [false, false] }
  s.hands[0] = null
  tick(s, 12)
  assert.equal(s.prepper.wipes, undefined)
  s.partner.hands[0] = null
  tick(s, 30)
  assert.equal(s.prepper.wipes, 6)
  assert.equal(s.clean.pearls[8], 1)
  s.slots[8] = null
  tick(s, 30)
  assert.equal(s.prepper.wipes, 7)
})
test('暂停分工、员工休息和重新接单均先归还抹布', () => {
  for (const id of ['店员清皮', '请备料员', '接单开关']) {
    const s = evening()
    start(s)
    act(s, id, 0)
    tick(s, 4)
    assert.equal(s.prepper.hands[0], null, id)
    assert.equal(s.clean.bench, 6, id)
    act(s, '抹布', 1)
    assert.equal(s.hands[1]?.tool, '抹布')
  }
})
test('员工擦台时自己能先冲冰盒，收工后日结只登实际擦拭', async () => {
  const { closingGuide } = await import('../../src/closing-guide.js')
  const s = evening()
  start(s)
  s.ice.used = true
  assert.equal(closingGuide(s)[0], '撤冰清洗')
  act(s, '撤冰清洗', 0)
  assert.match(act(s, '打烊', 0), /收尾/)
  tick(s, 40)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  assert.equal(s.ledger.prepper.wipes, 6)
})

test('老板擦台同时小禾拖地，两次归桶洗手，途中存档和日结守恒', () => {
  let s = evening()
  s.clean.floorTea = 1575
  s.clean.jugFloor = 525
  act(s, '抹布', 1)
  for (let i = 0; i < 200 && !s.prepper.mopped; i++) tick(s, 0.1)
  assert.equal(s.prepper.mopped, 200)
  assert.equal(s.clean.floorTea, 1375)
  assert.equal(s.prepper.hands[0].ml, 200)
  assert.match(act(s, '拖把', 0), /小禾/)
  assert.equal(s.hands[0], null)
  assert.deepEqual(s.clean.hands, [false, false])
  assert.ok(tasks(s).some((x) => x.includes('归桶')))
  s = unpackSave(packSave(s))
  for (let i = 0; i < 6; i++) act(s, '暴锤', 1)
  act(s, '抹布', 1)
  act(s, '清洗站', 1)
  for (let i = 0; i < 160 && s.prepper.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.prepper.mopped, 1200)
  assert.equal(s.prepper.dirty[0], true)
  assert.equal(s.clean.floorTea, 375)
  assert.ok(Math.abs(s.clean.jugFloor - 125) < 1e-7)
  tick(s, 25)
  assert.equal(s.prepper.mopped, 1575)
  assert.equal(s.clean.floorTea, 0)
  assert.equal(s.clean.jugFloor, undefined)
  assert.equal(s.ledger.handRinses, 3)
  assert.equal(s.prepper.dirty[0], false)
  act(s, '打烊', 0)
  assert.equal(s.phase, 'closed')
  assert.equal(s.ledger.prepper.mopped, 1575)
  assert.equal(s.ledger.roster.prepper.outputs[0].tasks.mopped, 1575)
})
test('撤销分工后小禾先归桶洗手，搭档接手不重复拖', () => {
  const s = room(evening())
  s.clean.floorTea = 500
  s.clean.bench = 0
  for (let i = 0; i < 200 && !s.prepper.mopped; i++) tick(s, 0.1)
  act(s, '店员清皮', 0)
  tick(s, 9)
  assert.equal(s.prepper.mopped, 200)
  assert.equal(s.prepper.hands[0], null)
  assert.equal(s.prepper.dirty[0], false)
  command(s, 1, { id: '拖把', h: 0 })
  command(s, 1, { id: '地面积茶', h: 0 })
  assert.equal(s.partner.hands[0].ml, 200)
  act(s, '店员清皮', 0)
  tick(s, 16)
  assert.equal(s.clean.floorTea, 100)
  assert.equal(s.prepper.mopped, 200)
})
test('阀下站人不穿脚拖，退到正常站位后能从侧面完成', () => {
  const s = evening()
  s.clean.floorTea = 470
  s.clean.bench = 0
  tick(s, 14, { x: -0.27, z: 1.02 })
  assert.equal(s.clean.floorTea, 470)
  tick(s, 24, { x: 0, z: 1.54 })
  assert.equal(s.prepper.mopped, 470)
  assert.equal(s.prepper.dirty[0], false)
})

function openGap() {
  const s = fresh()
  act(s, '请备料员', 0)
  act(s, '等客擦台', 0)
  s.phase = 'service'
  s.book.accepting = true
  s.book.next = 80
  s.clean.bench = 6
  return s
}

test('营业间隙按空垫擦台，读档后遇新单立即还布，不接管收摊任务', () => {
  let s = openGap()
  s.clean.pearls = { 8: 3 }
  s.slots[8] = { tea: 0 }
  s.clean.floorTea = 150
  start(s)
  assert.match(act(s, '抹布', 0), /等客擦台/)
  s = unpackSave(packSave(s))
  s.book.next = s.time + 0.1
  tick(s, 12)
  assert.equal(s.melon, 5)
  assert.equal(s.book.queue.length, 1)
  assert.equal(s.prepper.hands[0], null)
  assert.equal(s.clean.bench, 6)
  assert.equal(s.clean.pearls[8], 3)
  assert.equal(s.clean.floorTea, 150)
  assert.ok(s.prepper.idleWipe)
  s.book.queue = []
  s.book.next = s.time + 60
  tick(s, 24)
  assert.equal(s.prepper.wipes, 11)
  assert.equal(s.clean.pearls[8], 3)
  s.slots[8] = null
  tick(s, 20)
  assert.equal(s.prepper.wipes, 14)
  assert.equal(s.clean.floorTea, 150)
})

test('等客分工独立撤回，停单不越权，搭档先拿布小禾等归还', () => {
  for (const cancel of ['等客擦台', '接单开关', '请备料员']) {
    const s = openGap()
    start(s)
    act(s, cancel, 0)
    tick(s, 8)
    assert.equal(s.prepper.hands[0], null, cancel)
    assert.equal(s.clean.bench, 6, cancel)
  }
  const s = room(openGap())
  s.partner.hands[0] = { tool: '抹布' }
  tick(s, 12)
  assert.equal(s.clean.bench, 6)
  s.partner.hands[0] = null
  tick(s, 30)
  assert.equal(s.clean.bench, 0)
})

test('沾过汁再来单，归布洗手才切瓜，不把一擦记两次', () => {
  const s = openGap()
  for (let i = 0; i < 200 && !s.prepper.wipes; i++) tick(s, 0.1)
  assert.equal(s.prepper.wipes, 1)
  s.book.next = s.time + 0.01
  for (let i = 0; i < 80 && s.prepper.hands[0]; i++) tick(s, 0.1)
  assert.equal(s.prepper.dirty[0], true)
  const t = unpackSave(packSave(s))
  tick(t, 15)
  assert.equal(t.ledger.handRinses, 1)
  assert.equal(t.prepper.wipes, 1)
  assert.equal(t.melon, 5)
  assert.equal(t.prepper.dirty[0], false)
})

test('停单后小禾取勺，半路读档撤派仍送进侧槽；玩家能同时洗棒', () => {
  let s = evening()
  s.clean.scoop = 'dirty'
  for (let i = 0; i < 80 && !s.prepper.hands[0]; i++) tick(s, .1)
  assert.equal(s.prepper.hands[0]?.tool, '瓜勺')
  assert.match(act(s, '加瓜', 1), /小禾/)
  s = unpackSave(packSave(s))
  act(s, '店员清皮', 0)
  for (let i = 0; i < 80 && !s.clean.scoopWash; i++) tick(s, .1)
  assert.ok(s.clean.scoopWash > 1)
  assert.equal(s.prepper.hands[0], null)
  s.clean.rod = true
  act(s, '捣棒', 0)
  act(s, '清洗站', 0)
  tick(s, 1.65)
  assert.equal(s.clean.scoop, undefined)
  assert.equal(s.clean.scoopUse, 1)
  assert.ok(s.clean.cycle > 0)
})

test('去拿勺途中瓜到期、恢复接单或玩家先取，员工取消取勺且不报废', () => {
  for (const change of ['expire', 'resume', 'take']) {
    const s = evening()
    s.clean.scoop = 'dirty'
    s.fruitDates = [change === 'expire' ? .5 : 90]
    s.melon = 1
    tick(s, .3)
    assert.equal(s.prepper.task, '取瓜勺')
    if (change === 'resume') s.book.accepting = true
    if (change === 'take') act(s, '加瓜', 0)
    tick(s, 4)
    assert.equal(s.clean.scoop, change === 'take' ? 'held' : 'dirty')
    assert.equal(s.melon, 1)
    assert.equal(s.clean.scoopUse ?? 0, change === 'take' ? 1 : 0)
  }
})

test('原地连续擦，读档后保持接触；蓝桶两侧堵住就等，单人留侧位能归布洗手', () => {
  let s = evening()
  s.clean.bench = 3
  for (let i = 0; i < 200 && !s.prepper.wipes; i++) tick(s, .1)
  assert.equal(s.prepper.wipes, 1)
  s = unpackSave(packSave(s))
  tick(s, .21)
  assert.equal(s.prepper.wipes, 2)
  tick(s, 9, [{ x: 2.62, z: 1.14 }, { x: 3.26, z: 1.14 }])
  assert.equal(s.prepper.hands[0].tool, '抹布')
  assert.equal(s.prepper.wipeContact, undefined)
  assert.equal(s.prepper.task, '借过一下！')
  tick(s, 9, { x: 2.94, z: 1.54 })
  assert.equal(s.prepper.hands[0], null)
  assert.equal(s.ledger.handRinses, 1)
  assert.equal(s.prepper.wipes, 3)
})

test('营业中小禾等瓜勺残留到期才取，洗完归架，不扣新批次', () => {
  const s = evening()
  s.book.accepting = true
  s.clean.bench = 0
  s.clean.scoop = 'dirty'
  s.clean.scoopUntil = s.time + 6
  s.melon = 5
  s.fruitDates = Array(5).fill(230)
  for (let i = 0; i < 55; i++) tick(s, .1)
  assert.equal(s.clean.scoop, 'dirty')
  assert.notEqual(s.prepper.task, '取瓜勺')
  for (let i = 0; i < 140 && s.clean.scoop; i++) tick(s, .1)
  assert.equal(s.clean.scoop, undefined)
  assert.equal(s.clean.scoopUntil, undefined)
  assert.equal(s.clean.scoopUse, 1)
  assert.equal(s.melon, 5)
})
