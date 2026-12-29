import { guide } from '../../src/guide.js'
import { prepareFive } from '../../src/simulate-prep.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { act, fresh, tick, restore } from '../../src/shop.js'
import { staffAlert } from '../../src/staff.js'
import { teaLitres, teaRackSpace } from '../../src/tea-stock.js'
import { tasks } from '../../src/hygiene.js'
function setup() {
  const s = fresh()
  s.money = 200
  s.book.visits = 3
  for (const id of [
    '自动提篮',
    '装预投仓',
    '请备料员',
    '店员管茶',
    '店员备瓜',
    '烧水机',
    '接单开关',
    '接单开关',
  ])
    act(s, id, 0)
  return s
}
function carrying(s, tool) {
  for (let i = 0; i < 400; i++) {
    tick(s, 0.1)
    if (s.prepper.hands[0]?.tool === tool)
      return restore(JSON.parse(JSON.stringify(s)))
  }
  throw Error('未取到' + tool)
}
test('按五杯实际缺口凑两袋，送渣后手脏，洗完才继续。预投与弃渣都只算一次', () => {
  const s = carrying(setup(), '湿茶包')
  assert.equal(s.tea, 2000)
  assert.equal(s.prepper.teaLoaded, 2)
  assert.ok(tasks(s).some((t) => t.includes('送茶渣')))
  act(s, '请备料员', 0)
  for (let i = 0; i < 60 && !s.prepper.dirty[0]; i++) tick(s, 0.1)
  assert.equal(s.prepper.dirty[0], true)
  assert.equal(s.ledger.trash.tea, 1)
  assert.equal(s.prepper.trashBags, undefined)
  tick(s, 10)
  assert.equal(s.prepper.dirty[0], false)
  assert.equal(s.prepper.teaWaste, 1)
  assert.equal(s.prepper.outputs[0].tasks.teaLoaded, 2)
  assert.equal(s.prepper.outputs[0].tasks.teaWaste, 1)
  assert.equal(s.ledger.flows.茶底, -200)
})
test('先拿第一小袋后撤单、撤派、真人抢先投茶或关机，干包都能归架', () => {
  for (const reason of ['撤单', '店员管茶', '抢先投茶', '烧水机']) {
    const s = carrying(setup(), '茶包')
    assert.equal(teaRackSpace(s), 0)
    if (reason === '撤单') s.book.queue = []
    else if (reason === '抢先投茶') {
      act(s, '茶包', 1)
      act(s, '预投茶包', 1)
    } else act(s, reason, 0)
    tick(s, 18)
    const mine = reason === '抢先投茶'
    assert.equal(teaLitres(s.leaves), mine ? 12 : 15)
    assert.equal(s.tea, mine ? 3000 : 0)
    assert.equal(s.prepper.teaLoaded, undefined)
    assert.ok(!s.prepper.hands[0])
  }
})
test('主备两只湿包要分开送，撤掉清桶派工后不擅自取第三次', () => {
  const s = setup()
  s.book.queue = []
  act(s, '备茶桶', 0)
  s.reserve.leaves.spent = s.leaves.spent = true
  tick(s, 40)
  assert.equal(s.prepper.teaWaste, 2)
  assert.equal(s.ledger.trash.tea, 2)
  assert.equal(s.ledger.preloaded, undefined)
  act(s, '店员管茶', 0)
  s.leaves.spent = true
  tick(s, 10)
  assert.equal(s.prepper.teaWaste, 2)
  assert.equal(s.leaves.spent, true)
})
test('主桶够用不催开机，停补不足才喊，恢复后扣除手中可分的纯茶', () => {
  const s = setup()
  act(s, '烧水机', 0)
  s.tea = 1500
  s.teaDate = 150
  assert.equal(staffAlert(s, s.prepper), '')
  s.tea = 0
  assert.match(staffAlert(s, s.prepper), /还没开/)
  act(s, '烧水机', 0)
  act(s, '补水开关', 0)
  tick(s, 6)
  assert.match(staffAlert(s, s.prepper), /差2升/)
  assert.equal(s.prepper.teaLoaded, undefined)
  act(s, '补水开关', 0)
  s.hands[0] = { tool: '分茶壶', tea: 600, until: 180 }
  tick(s, 25)
  assert.equal(s.prepper.teaLoaded, 1)
  assert.equal(s.tea, 1000)
})

function runner() {
  const s = fresh()
  s.leaves.packets = 1
  s.leaves.eta = 0
  act(s, '请备料员', 0)
  act(s, '店员管茶', 1)
  return s
}
test('小禾持盒读档时不能再叫货，架上留一组，补十二袋，余三袋退回后场', () => {
  const s = carrying(runner(), '茶盒')
  assert.equal(s.prepper.hands[0].litres, 15)
  assert.ok(tasks(s).some((t) => t.includes('茶盒')))
  assert.match(act(s, '订茶', 1), /小禾/)
  assert.match(act(s, '收茶', 0), /小禾/)
  assert.equal(s.leaves.eta, null)
  tick(s, 25)
  assert.equal(s.prepper.teaShelved, 12)
  assert.equal(teaLitres(s.leaves), 15)
  assert.equal(s.leaves.dockBags, 3)
  assert.equal(s.leaves.eta, 0)
  assert.equal(s.ledger.flows.茶底, undefined)
  assert.equal(s.prepper.teaDuty, undefined)
})
test('补架途中暂停或撤派，原盒送回；真人先取走后不空跑、不另订', () => {
  for (const id of ['请备料员', '店员管茶']) {
    const s = carrying(runner(), '茶盒')
    act(s, id, 1)
    tick(s, 15)
    assert.equal(s.leaves.dockBags, 15)
    assert.equal(s.leaves.eta, 0)
    assert.equal(teaLitres(s.leaves), 3)
    assert.equal(s.prepper.teaShelved, undefined)
  }
  const s = runner()
  tick(s, 0.4)
  assert.equal(s.prepper.target, '收茶')
  act(s, '收茶', 0)
  tick(s, 10)
  assert.equal(s.hands[0].litres, 15)
  assert.equal(s.leaves.eta, null)
  assert.equal(s.prepper.teaShelved, undefined)
})
test('杯中19.2毫升和桶中2980.8毫升一起算，临界点不多订一盒', () => {
  const s = runner()
  s.leaves = { ...s.leaves, packets: 4, eta: null }
  s.tea = 2980.8
  s.teaDate = 240
  s.loader = { packet: { tool: '茶包', litres: 3 } }
  s.book.visits = 4
  s.book.contracts = 1
  act(s, '接单开关', 0)
  act(s, '接单开关', 0)
  const o = s.book.queue[0]
  o.qty = o.left = 60
  s.slots[1] = { label: { id: o.id, n: 1 }, tea: 19.2, until: 240 }
  tick(s, 8)
  assert.equal(s.leaves.eta, null)
  s.tea -= 100
  tick(s, 8)
  assert.ok(s.leaves.eta > 0)
})
function rush() {
  const s = setup()
  act(s, '店员管茶', 0)
  act(s, '装备料屏', 0)
  act(s, '接单开关', 0)
  tick(s, 78)
  act(s, '接单开关', 0)
  act(s, '店员管茶', 0)
  return s
}
test('同四单，队首只投一升，全队按2480毫升投三升，切换范围不授权叫货', () => {
  const missing = setup()
  assert.match(act(missing, '茶单范围', 1), /备料屏/)
  assert.ok(!missing.prepper.teaQueue)
  for (const mode of [false, true]) {
    const s = rush()
    if (mode) act(s, '茶单范围', 1)
    assert.ok(!s.prepper.teaSupply)
    tick(s, 20)
    assert.equal(s.prepper.teaLoaded, mode ? 3 : 1)
  }
})
test('持三升包读档后缩回队首会退包', () => {
  const s = rush()
  act(s, '茶单范围', 1)
  const w = carrying(s, '茶包')
  assert.equal(w.prepper.hands[0].litres, 3)
  act(w, '茶单范围', 1)
  tick(w, 20)
  assert.equal(w.prepper.teaLoaded, 1)
  assert.equal(teaLitres(w.leaves), 14)
})
test('全队扣掉已贴签的队首和后单，再扣一次公用茶，按最严容差决定再泡几升', () => {
  for (const reserve of [880, 879, 1855, 1854]) {
    const s = rush()
    act(s, '茶单范围', 1)
    for (const [i, o] of [s.book.queue[0], s.book.queue.at(-1)].entries()) {
      s.slots[i] = { tea: 300, label: { id: o.id, n: 1 } }
    }
    s.tea = reserve
    s.teaDate = 240
    tick(s, 10)
    assert.equal(
      s.loader.packet?.litres,
      reserve === 1855 ? undefined : reserve === 879 ? 2 : 1,
    )
  }
})
test('只派叫货，架上两升够队首却不够全队，切范围后才叫货', () => {
  const s = rush()
  act(s, '店员管茶', 0)
  act(s, '店员管茶', 1)
  Object.assign(s.leaves, { packets: 0, singles: 2, eta: null })
  assert.equal(teaLitres(s.leaves), 2)
  tick(s, 6)
  assert.equal(s.leaves.eta, null)
  act(s, '茶单范围', 1)
  tick(s, 6)
  assert.ok(s.leaves.eta > 0)
  assert.equal(s.prepper.teaLoaded, undefined)
})
function upper() {
  const s = fresh()
  s.money = 400
  s.book.visits = 3
  prepareFive(s)
  for (const id of [
    '备茶桶',
    '备桶提篮器',
    '请备料员',
    '店员备瓜',
    '烧水机',
    '接单开关',
    '接单开关',
  ])
    act(s, id, 0)
  assert.match(act(s, '备桶提篮器', 1), /先开启/)
  act(s, '空桶自补', 0)
  act(s, '备桶提篮器', 1)
  return s
}
test('备桶独立派工，无主桶预投仓也能先备杯，主桶出茶时高位桶可以泡茶', () => {
  const s = upper()
  tick(s, 1)
  assert.equal(guide(s)[0], '取杯')
  s.tea = 1000
  s.teaDate = s.time + 240
  act(s, '取杯', 0)
  act(s, '标签机', 0)
  act(s, 1, 0)
  act(s, '茶阀', 0)
  tick(s, 3)
  assert.ok(s.reserve.brew && s.open)
  assert.equal(s.prepper.reserveLitres, 1)
  act(s, '茶阀', 0)
  tick(s, 16)
  assert.equal(s.reserve.tea, 1000)
  assert.equal(s.prepper.teaWaste, 1)
  assert.equal(s.ledger.water, 1)
})
test('停自补、撤下备桶分工或订单取消，拿到一半的干包均可退架', () => {
  for (const stop of ['停用自补', '备桶提篮器', '撤单']) {
    const s = carrying(upper(), '茶包')
    if (stop === '撤单') s.book.queue = []
    else act(s, stop, 1)
    tick(s, 15)
    assert.ok(!s.prepper.hands[0])
    assert.equal(teaLitres(s.leaves), 15)
    assert.equal(s.ledger.water ?? 0, 0)
  }
})
test('双桶同时派工，先投主仓再并泡上桶，六升需求不叠加第三包', () => {
  const s = upper()
  for (const id of ['自动提篮', '装预投仓', '店员管茶']) act(s, id, 0)
  const order = s.book.queue[0]
  order.qty = order.left = 20
  tick(s, 30)
  assert.equal(s.tea, 3000)
  assert.equal(s.reserve.tea, 3000)
  assert.equal(s.prepper.reserveLitres, 3)
  assert.equal(s.prepper.teaLoaded, 3)
  assert.equal(s.loader.packet, undefined)
  assert.equal(teaLitres(s.leaves), 9)
  assert.equal(s.ledger.water, 6)
})

test('备茶过期有单才换，投包前不弃旧茶，读档后补一次并记损耗', () => {
  for (const cancel of [true, false]) {
    let s = upper()
    s.reserve.tea = 1600
    s.reserve.teaDate = s.time
    const before = s.ledger.wasteTea
    s = carrying(s, '茶包')
    assert.equal(s.reserve.tea, 1600)
    assert.equal(s.tea, 0)
    if (cancel) s.book.queue = []
    tick(s, 32)
    assert.equal(s.ledger.wasteTea - before, cancel ? 0 : 1600)
    assert.equal(s.prepper.reserveLitres ?? 0, cancel ? 0 : 2)
    assert.equal(s.tea, cancel ? 0 : 2000)
    assert.equal(teaLitres(s.leaves), cancel ? 15 : 13)
  }
})

test('小禾按剩余配方算泡量和缺水，同名纯茶不压成两升', () => {
  for (const [drink, event, litres] of [
    ['latte', '团建', 2],
    ['boba', undefined, 2],
    ['jasmine', '校庆', 3],
  ]) {
    const s = setup()
    const o = s.book.queue[0]
    Object.assign(o, {
      event,
      qty: 20,
      left: 20,
      items: Array.from({ length: 20 }, () => ({ drink })),
    })
    s.boiler.hold = true
    s.boiler.litres = 1
    assert.match(
      staffAlert(s, s.prepper),
      new RegExp('差' + (litres - 1) + '升'),
    )
    s.boiler.litres = litres
    assert.equal(staffAlert(s, s.prepper), '')
    tick(s, 10)
    assert.equal(s.prepper.teaLoaded, litres)
  }
})
test('无预投包也报过期。高位茶必须来得及流完才能建议下放', () => {
  const s = upper()
  s.tea = 500
  s.teaDate = s.time
  const v = s.reserve
  v.tea = 2000
  v.teaDate = s.time + 2
  assert.match(staffAlert(s, s.prepper), /排掉/)
  s.tea = 0
  assert.match(staffAlert(s, s.prepper), /来不及下放/)
  s.tea = 500
  v.teaDate += 1
  s.open = true
  assert.match(staffAlert(s, s.prepper), /先关出茶阀/)
  s.open = false
  assert.match(staffAlert(s, s.prepper), /排掉/)
  assert.match(act(s, "备茶下放", 0), /来不及/)
  assert.equal(s.tea, 500)
  v.teaDate += 3
  assert.match(staffAlert(s, s.prepper), /备茶下放/)
  act(s, '备茶下放', 0)
  assert.equal(v.flow, 5)
  assert.equal(s.ledger.wasteTea, 500)
})

test('主桶过期，有单连续按排茶，停工松手，玩家接力后只补一次新茶', () => {
  let s = setup()
  s.tea = 1500
  s.teaDate = 0.2
  for (let i = 0; i < 100 && !(s.ledger.teaLoss?.staffDrain > 300); i++)
    tick(s, 0.1)
  const removed = s.ledger.teaLoss.staffDrain
  assert.ok(removed >= 300 && removed <= 401)
  s = restore(JSON.parse(JSON.stringify(s)))
  act(s, '店员管茶', 0)
  tick(s, 0.5)
  assert.equal(s.ledger.teaLoss.staffDrain, removed)
  act(s, '排茶', 0, 0.1)
  assert.ok(Math.abs(s.ledger.drained - 100) < 1e-6)
  act(s, '店员管茶', 0)
  tick(s, 32)
  assert.equal(s.tea, 2000)
  assert.equal(s.prepper.teaLoaded, 2)
  assert.ok(Math.abs(s.ledger.teaLoss.staffDrain - 1400) < 1e-6)
  assert.equal(s.ledger.teaLoss.staffDrain, s.ledger.teaLoss.staffDrainExpired)
  assert.ok(Math.abs(s.ledger.wasteTea - 1500) < 1e-6)
})
test('主桶过期优先下放能放完的备茶，沿用原期限，不连排新茶', () => {
  const s = upper()
  act(s, '店员管茶', 0)
  s.tea = 750
  s.teaDate = 0.1
  s.reserve.tea = 2000
  s.reserve.teaDate = 119
  tick(s, 12)
  assert.equal(s.ledger.teaLoss.replacedExpired, 750)
  assert.equal(s.ledger.teaLoss.staffDrain, undefined)
  assert.equal(s.teaDate, 119)
  assert.ok(Math.abs(s.tea - 2000) < 1e-6)
  assert.equal(s.reserve.tea, 0)
})
test('撤单、被挡、玩家换批和剩一秒的茶都不能擅自排掉', () => {
  for (const reason of ['撤单', '被挡', '换批', '临期']) {
    const s = setup()
    s.tea = 1800
    s.teaDate = 0.1
    for (
      let i = 0;
      i < 100 && !(s.prepper.task === '排过期茶' && s.prepper.progress === 2);
      i++
    )
      tick(s, 0.1)
    assert.equal(s.prepper.progress, 2)
    if (reason === '撤单') s.book.queue = []
    if (reason === '换批') {
      s.teaDate = s.time + 360
      s.tea = 1900
    }
    if (reason === '临期') s.teaDate = s.time + 1
    const before = s.tea
    tick(
      s,
      0.9,
      reason === '被挡' ? { x: s.prepper.x, z: s.prepper.z } : undefined,
    )
    assert.equal(s.tea, before, reason)
    assert.equal(s.ledger.teaLoss?.staffDrain, undefined)
  }
})
