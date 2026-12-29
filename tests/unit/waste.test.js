import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, act, tick, restore } from '../../src/shop.js'
import { room, command } from '../../src/coop.js'
import { closingGuide, checkoutHint } from '../../src/closing-guide.js'
import { prepareFive, heatWater } from '../../src/simulate-prep.js'
import { fill } from '../../src/waste.js'
import { tasks } from '../../src/hygiene.js'

test('收尾先停单，待交付时保留原料，不清锅也不撤冰', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  s.ice.used = true
  assert.equal(closingGuide(s)[0], '接单开关')
  act(s, '接单开关', 0)
  assert.equal(closingGuide(s)[0], '烧水机')
  assert.equal(s.ice.bin, 12)
})
test('同一桶厨余只能提一次，读档保留两席扎袋、投放和各手卫生', () => {
  const s = room()
  s.prep.rinds = 4
  act(s, '清果皮', 0)
  command(s, 1, { id: '扎袋', h: 1 })
  act(s, '扎袋', 1)
  assert.equal(s.hands[1], null)
  assert.equal(s.partner.hands[1].count, 8)
  assert.equal(fill(s.bin), 0)
  const t = room(JSON.parse(JSON.stringify(s)))
  assert.match(act(t, '打烊', 1), /厨余/)
  command(t, 1, { id: '厨余桶', h: 1 })
  command(t, 1, { id: '厨余桶', h: 1 })
  assert.deepEqual(t.ledger.trash, { bags: 1, peels: 4, tea: 0 })
  assert.deepEqual(t.clean.hands, [true, false])
  assert.deepEqual(t.partner.dirty, [false, true])
})
test('超容保留果皮和湿茶包，换袋后继续，投放不吞另一只手的物品', () => {
  const s = fresh()
  s.bin = { peels: 4, tea: 4 }
  s.prep.rinds = 1
  s.leaves.spent = true
  act(s, '取茶渣', 0)
  act(s, '倒掉', 0)
  act(s, '清果皮', 1)
  assert.equal(s.prep.rinds, 1)
  assert.equal(s.hands[0].tool, '湿茶包')
  assert.equal(fill(s.bin), 12)
  act(s, '扎袋', 1)
  act(s, '厨余桶', 1)
  act(s, '倒掉', 0)
  act(s, '清果皮', 1)
  assert.equal(fill(s.bin), 3)
  assert.equal(s.ledger.trash.tea, 4)
})
test('满台茶渍、残瓜、煮锅和过浸茶同时收尾，洗布中断读档后可清场', () => {
  let s = fresh()
  heatWater(s, 5)
  act(s, '珍珠锅', 0)
  act(s, '茶包', 0)
  act(s, '泡茶', 0)
  prepareFive(s)
  act(s, '取杯', 0)
  act(s, '加瓜', 0)
  act(s, '暴锤', 0)
  act(s, 1, 0)
  tick(s, 50)
  s.spill = 2100
  let swapped = false
  for (let i = 0; i < 90 && s.phase !== 'closed'; i++) {
    const [id, label] = closingGuide(s)
    if (id !== null) act(s, id, label.includes('右键') ? 1 : 0)
    if (label.includes('换一块')) {
      swapped = true
      s = restore(JSON.parse(JSON.stringify(s)))
    }
    tick(s, 0.25)
  }
  assert.ok(swapped)
  assert.deepEqual(tasks(s), [])
  assert.equal(s.phase, 'closed')
  assert.equal(s.history[0].wasteTea, 3000)
  assert.equal(s.history[0].wastePearls, 6)
  assert.deepEqual(s.history[0].trash, { peels: 1, tea: 1, bags: 1 })
})
test('前台满且两手各一包湿茶，能直接送后场腾手，不虚增袋数', () => {
  const s = fresh()
  s.bin = { tea: 12, peels: 0 }
  for (const h of [0, 1]) {
    s.leaves.spent = true
    act(s, '取茶渣', h)
  }
  for (let i = 0; i < 20 && s.phase !== 'closed'; i++) {
    const [id, label] = closingGuide(s)
    if (id != null) act(s, id, label.includes('右键') ? 1 : 0)
    tick(s, 0.3)
  }
  assert.equal(s.phase, 'closed')
  assert.deepEqual(s.history[0].trash, { bags: 1, peels: 0, tea: 14 })
})

test('打烊前只报这次将弃的物料，杯中茶隔夜留台，预览不改库存', () => {
  const s = room()
  s.money = 200
  act(s, '备茶桶', 0)
  s.reserve.tea = 500
  s.tea = 300
  s.kitchen.milk = 130
  s.melon = 2
  s.prep.catchDates = [123]
  s.boiler.progress = 1
  s.ledger.wasteTea = 200
  s.slots[3] = { tea: 60 }
  s.slots[4] = { tea: 20, stale: true }
  s.partner.hands[1] = { tea: 0, milk: 130 }
  const before = structuredClone(s)
  assert.equal(closingGuide(s)[0], 4)
  const line = checkoutHint(s)
  assert.match(
    line,
    /茶 800 ml、切瓜 3 份、奶 130 ml、冰 12 份、热水 500 ml · 另有 2 杯隔夜作废/,
  )
  assert.deepEqual(s, before)
  act(s, '打烊', 0)
  const d = s.history[0]
  assert.deepEqual(
    [
      d.closingTea,
      d.wasteTea,
      d.wasteFruit,
      d.wasteMilk,
      d.wasteIce,
      d.drainedWater,
    ],
    [800, 1000, 3, 130, 12, 0.5],
  )
  assert.equal(s.slots[3].stale, true)
  assert.equal(s.partner.hands[1].stale, true)
})
test('洗净的壶挡着洗棒，先扔厨余洗手或挂棒，双手解开后能结账', () => {
  for (const trash of [true, false]) {
    const s = fresh()
    s.money = 200
    act(s, '大口阀', 0)
    s.jug.dock.until = 100
    act(s, '壶座', 0)
    act(s, '清洗站', 0)
    tick(s, 3)
    act(s, '捣棒', 0)
    s.clean.rod = true
    if (trash) {
      s.bin.tea = 1
      act(s, '扎袋', 1)
    } else {
      act(s, '定量奶壶', 1)
      s.hands[1].until = 100
    }
    assert.equal(closingGuide(s)[0], trash ? '厨余桶' : '捣棒')
    for (let i = 0; i < 40 && s.phase !== 'closed'; i++) {
      const [id, text] = closingGuide(s)
      if (id != null) act(s, id, text.includes('右键') ? 1 : 0)
      tick(s, 0.3)
    }
    assert.equal(s.phase, 'closed')
    assert.equal(s.clean.rod, false)
    assert.equal(s.jug.dock.tea, 0)
  }
})

test('尾单手动放茶时盯杯关阀，空出手才去停单', () => {
  const s = fresh()
  act(s, '接单开关', 0)
  s.tea = 3000
  s.teaDate = 300
  act(s, '取杯', 0)
  assert.match(closingGuide(s)[1], /右键点绿屏/)
  act(s, 1, 0)
  act(s, '茶阀', 0)
  assert.match(closingGuide(s)[1], /盯住/)
  tick(s, 3.75)
  assert.match(closingGuide(s)[1], /关水/)
  act(s, '茶阀', 0)
  assert.equal(closingGuide(s)[0], '接单开关')
  assert.equal(s.book.accepting, true)
  assert.equal(s.slots[1].tea, 300)
})
