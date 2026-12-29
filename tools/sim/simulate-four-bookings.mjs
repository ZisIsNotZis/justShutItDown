import assert from 'node:assert/strict'
import { fourBookings } from './simulate-ice-window.mjs'
import { shareDairy } from '../../src/staff.js'
import { operator } from './simulate-operator.mjs'
export function openFourBookings(delegate = false, reach = 0.55, rack) {
  const s = fourBookings()
  const paid = []
  const { seq, use, move, wait, until, stats } = operator(
    s,
    1.54,
    () => {
      if (s.served > (paid.at(-1)?.[0] ?? 0))
        paid.push([s.served, Math.round((s.time - s.ledger.opened) * 10) / 10])
    },
    reach,
    true,
  )
  if (rack) use('订杯')
  if (rack === 'runner') seq('请备料员', '店员补杯')
  seq('烧水机', '收奶', '奶架', '收奶', '奶架', '订奶', '鲜奶')
  until(() => s.boiler.litres >= 3, 8)
  seq('茶包', '泡茶', '制冰机', '加冰')
  until(() => s.steepedAt != null, 10)
  seq('泡茶', '取茶渣', '倒掉', '清洗站', '请店员', '店员装袋')
  if (delegate) use('店员奶糖', 1)
  until(() => s.dairy.dock.length, 30)
  seq('收奶', '奶架')
  assert.equal(s.tea, 3000)
  assert.equal(s.kitchen.milk, 780)
  assert.equal(s.dairy.shelf.length, 2)
  assert.equal(s.syrup.left, 4)
  assert.ok(s.staff?.bagging)
  if (rack === 'runner') assert.equal(s.cupStock, 10)
  else if (rack) {
    if (rack === 'twin') use('双列杯架')
    use('收杯')
    if (rack === 'twin') use('收杯', 1)
    use('取杯')
    if (rack === 'twin') use('取杯', 1)
    assert.equal(s.cupStock, rack === 'twin' ? 20 : 10)
  }
  seq('接单开关', '接单开关')
  return { s, paid, seq, use, move, wait, until, stats }
}

export function fourRush(
  delegate = false,
  reach = 0.55,
  observe = () => {},
  rack,
) {
  let assists = 0
  const { s, paid, seq, use, move, wait, until, stats } = openFourBookings(
    delegate,
    reach,
    rack,
  )
  const before = stats()
  for (let i = 0; i < 16; i++) {
    if (!delegate && !s.kitchen.milk) use('鲜奶')
    if (!delegate && !s.syrup.left) seq('糖瓶架', '糖泵', '糖瓶架')
    if (i === 12) seq('制冰机', '加冰')
    if (rack === 'single' && i === 10) seq('收杯', '取杯')
    seq('取杯', '标签机')
    const c = s.hands[0]
    assert.ok(c?.label)
    seq(1, '茶阀')
    if (s.tea < 220) {
      until(() => !s.open, 3)
      seq('小茶包', '泡茶')
      until(() => s.steepedAt != null, 10)
      seq('泡茶', '茶阀')
    }
    wait((220 - c.tea) / 80 - 0.14)
    use('茶阀')
    use(1)
    assert.equal(s.hands[0], c)
    assert.ok(Math.abs(c.tea - 220) < 1e-6)
    const order = s.book.queue.find((o) => o.id === c.label.id)
    const help = delegate === 'shared' && shareDairy(s, c, order)
    if (help) observe(s, help)
    if (!delegate) {
      assists++
      seq('鲜奶', '糖泵')
      until(() => !c.dose, 3)
      assert.equal(c.milk, 130)
      assert.equal(c.sugar, 1)
    } else if (help === '鲜奶') {
      assists++
      use('鲜奶')
      until(() => !c.dose, 3)
      assert.equal(c.milk, 130)
    }
    if (delegate === 'shared' && shareDairy(s, c, order) === '糖泵') {
      use('糖泵')
      until(() => !c.dose, 3)
      assert.equal(c.sugar, 1)
    }
    const empty = () => s.slots.findIndex((cup, i) => i >= 8 && i <= 12 && !cup)
    until(() => empty() >= 0, 40)
    use(empty())
    assert.equal(s.hands[0], null)
  }
  move(-1.3)
  until(() => s.served === 16, 130)
  const end = stats()
  return {
    s,
    assists,
    totalWalk: end.walked,
    paid,
    walked: end.walked - before.walked,
    actions: end.actions - before.actions,
    blocked: end.blocked - before.blocked,
  }
}
