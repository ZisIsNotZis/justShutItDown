import { sportsMorning } from '../../tools/sim/simulate-sports.mjs'
import { act, tick, fresh, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { teaPlan, teaDemandMl, planBackup, teaPlanNote } from '../../src/tea-plan.js'
import { run } from '../../tools/sim/simulate-recovery.mjs'
import { handover } from '../../tools/mixed-sugar.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
function ready(visits) {
  const s = fresh()
  s.melon = 5
  s.fruitDates = Array(5).fill(240)
  s.book.visits = visits
  act(s, '烧水机', 0)
  tick(s, 7)
  return s
}
test('首杯一升、五杯两升、团建三升，实际投料计费，跨档不重复取袋', () => {
  for (const [visits, contracts, litres] of [
    [0, 0, 1],
    [3, 0, 2],
    [3, 1, 3],
  ]) {
    let s = ready(visits)
    s.book.contracts = contracts
    for (let i = 0; i < (litres === 2 ? 2 : 1); i++) {
      const [id] = guide(s)
      assert.equal(id, litres === 3 ? '茶包' : '小茶包')
      act(s, id, 1)
      s = restore(JSON.parse(JSON.stringify(s)))
      if (litres === 2 && !i) assert.match(guide(s)[1], /右键再取/)
    }
    assert.equal(guide(s)[0], '泡茶')
    act(s, '泡茶', 1)
    assert.equal(s.batch, litres * 1000)
    assert.equal(s.ledger.flows.茶底, -litres * 100)
  }
})
test('整组照常投，架上只剩一袋不反复叫取第二袋', () => {
  const s = ready(0)
  act(s, '茶包', 0)
  assert.equal(guide(s)[0], '泡茶')
  const b = ready(3)
  b.leaves.packets = 0
  b.leaves.singles = 1
  act(b, '小茶包', 0)
  assert.equal(guide(b)[0], '泡茶')
})
test('拼单按各杯茶量扣除已接部分，过期杯不抵扣', () => {
  const s = handover()
  s.book.queue = [s.book.queue.find((o) => o.id === s.slots[8].label.id)]
  const before = teaPlan(s).ml
  s.slots[8].until = s.time
  assert.equal(teaPlan(s).ml, before + 220)
  s.slots[9].tea = 100
  assert.equal(teaPlan(s).ml, before + 340)
})
test('分层杯已接足最后一杯纯茶时不再开锅，能直接打烊', () => {
  const result = run(17, '寄售奶', 4)
  assert.equal(result.reason, '')
  assert.equal(result.served, 4)
})

test('已装备料屏时，开早用屏上运动会预订量，整单下架后不再多泡', () => {
  const s = sportsMorning()
  act(s, '装备料屏', 0)
  assert.deepEqual(teaPlan(s), { ml: 4800, litres: 3 })
  act(s, '下架boba', 0)
  assert.equal(teaPlan(s).litres, 1)
})

function fourTickets() {
  const s = ready(0)
  act(s, '装备料屏', 0)
  act(s, '接单开关', 0)
  tick(s, 79)
  return s
}
test('营业点看备料才合算四张签，扣除后单在制杯，队首和骑手仍按单算', () => {
  const s = fourTickets()
  assert.deepEqual(teaPlan(s), { ml: 1280, litres: 2 })
  assert.equal(teaDemandMl(s), 300)
  const last = s.book.queue.at(-1)
  const c = (s.slots[8] = { tea: 290, label: { id: last.id, n: 1 } })
  assert.deepEqual(teaPlan(s), { ml: 980, litres: 1 })
  assert.equal(teaDemandMl(s, last), 0)
  assert.match(teaPlanNote(s)[0], /4 单.*980 ml/)
  c.label.void = true
  assert.equal(teaPlan(s).ml, 1280)
  for (const page of ['看明早', '看余签', '回订单']) {
    act(s, page, 0)
    assert.deepEqual(teaPlan(s), { ml: 300, litres: 1 })
    assert.deepEqual(teaPlanNote(s), [])
  }
})
test('四单开着接单，未来客人不计，主桶尚有一升时只给备桶补一袋', () => {
  const s = fourTickets()
  s.money = 100
  act(s, '备茶桶', 0)
  s.tea = 1000
  s.teaDate = s.time + 240
  assert.equal(s.book.queue.length, 4)
  assert.match(planBackup(s, -1)[1], /备桶缺口 280 ml/)
  act(s, '回订单', 0)
  assert.equal(planBackup(s, -1), undefined)
  act(s, '看备料', 0)
  tick(s, 26)
  assert.equal(s.book.queue.length, 5)
  assert.equal(teaPlan(s).ml, 1500)
})

test('联动泵扫过尾排才抵备桶用量，壶停、签断、临期与半杯都重算', () => {
  const s = ready(0)
  s.money = 100
  act(s, '备茶桶', 0)
  s.tea = 930
  s.teaDate = s.time + 240
  s.phase = 'service'
  const o = { id: 1, qty: 12, left: 12, drink: 'melon', ice: true, sugar: 0 }
  s.book.queue = [o]
  s.press = { index: 4, stage: 'travel', linked: true, next: s.time + 0.24 }
  s.jug = { dock: { tool: '分茶壶', tea: 1200, until: s.time + 120 } }
  for (let i = 4; i <= 7; i++)
    s.slots[i] = {
      label: { ...o, n: i },
      tea: 0,
      hits: 0,
      fruit: true,
      lid: false,
      ice: false,
      until: s.time + 90,
    }
  const plan = () => planBackup(s, -1)[1]
  assert.match(plan(), /备桶缺口 1470 ml/)
  assert.equal(teaDemandMl(s), 3600)
  s.press.stop = true
  assert.match(plan(), /备桶缺口 2670 ml/)
  s.press.stop = false
  s.slots[5].label.void = true
  assert.match(plan(), /备桶缺口 2370 ml/)
  s.slots[5].label.void = false
  s.jug.dock.until = s.time + 1
  assert.match(plan(), /备桶缺口 2670 ml/)
  s.jug.dock.until = s.time + 90
  s.jug.dock.tea = 1050
  Object.assign(s.slots[4], { tea: 150, hits: 4 })
  assert.match(plan(), /备桶缺口 1470 ml/)
  s.jug.dock.tea = 500
  assert.match(plan(), /备桶缺口 2020 ml/)
})

test('固定合算后翻余签、看明早和回订单都按现有杯，取消后还原按页计算', () => {
  let s = fourTickets()
  act(s, '回订单', 0)
  const cash = s.money
  const queue = structuredClone(s.book.queue)
  assert.equal(teaPlan(s).litres, 1)
  act(s, '固定合算', 0)
  act(s, '固定合算', 0)
  for (const id of ['看余签', '看备料', '看明早', '回订单']) {
    act(s, id, 0)
    s = restore(JSON.parse(JSON.stringify(s)))
    assert.equal(teaPlan(s).litres, 2)
    assert.match(teaPlanNote(s)[0], /已固定.*4 单.*1280 ml/)
    assert.equal(teaDemandMl(s), 300)
  }
  assert.deepEqual(s.book.queue, queue)
  assert.equal(s.money, cash)
  act(s, '固定合算', 1)
  assert.equal(teaPlan(s).litres, 1)
  assert.deepEqual(teaPlanNote(s), [])
})
