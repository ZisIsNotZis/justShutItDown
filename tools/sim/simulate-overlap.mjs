import { operator } from './simulate-operator.mjs'
import { washSeconds, chopInterval } from '../../src/melon.js'
import { recipe } from '../../src/drinks.js'
import { syrupExpired } from '../../src/syrup.js'
import assert from 'node:assert/strict'
import { classOrder, reload } from './simulate-sports.mjs'
import { act } from '../../src/shop.js'
import { resetStations } from '../../src/simulate-prep.js'
import { prepReport } from '../../src/prep-screen.js'
// Match check-shortage's fixture. Only the invitation and expiring carton
// are injected. The school order was earned in the previous shifts.
export function overlapMorning() {
  let s = classOrder()
  s.book.office = { qty: 100, take: 100 }
  s.dairy.shelf.push({ through: s.day })
  const use = (id, h = 0) => act(s, id, h)
  for (const id of [
    '上架melon',
    '订三箱',
    '订奶',
    '装备料屏',
    '货架感应',
    '算缺口',
    '小叶接5',
  ])
    use(id)
  const quote = prepReport(s).quote
  use('清锅')
  resetStations(s)
  use('打烊')
  assert.equal(s.phase, 'closed')
  use('次日')
  return { s: reload(s), quote }
}
export function overlap({ clean = true, front = true, hold = false } = {}) {
  const { s, quote } = overlapMorning()
  const use = (id, h = 0) => act(s, id, h)
  const buckets = []
  const {
    wait,
    seq,
    use: go,
    stats,
    until,
  } = operator(s, 1.54, () => {}, 0.3, true, true)
  if (hold) {
    go('按单烧水')
    assert.equal(s.boiler.limit, 19)
  }
  seq(
    '订茶',
    '订杯',
    '奶架',
    '订干珠',
    '烧水机',
    '收货',
    '取瓜',
    '取瓜',
    '洗瓜',
  )
  wait(washSeconds)
  seq('洗瓜', '切瓜')
  for (let i = 0; i < 7; i++) {
    wait(chopInterval)
    go('切瓜')
  }
  assert.equal(s.melon, 5)
  seq('茶包', '泡茶')
  if (clean) seq('清果皮', '扎袋', '厨余桶', '清洗站')
  until(() => s.steepedAt != null)
  go('泡茶')
  seq('接单开关', '接单开关')
  let pots = 0
  for (let n = 1; n <= 29; n++) {
    const o = s.book.queue[0]
    if (!o) throw Error('no order ' + s.time)
    const line = o.items?.[o.qty - o.left] ?? o
    if (front && !s.ice.bin) {
      seq('制冰机', '加冰')
      buckets.push(s.ice.bin)
    }
    const r = recipe(line)

    if (!s.cupStock) {
      seq('收杯', '取杯')
      assert.equal(s.cupStock, 10)
    }
    if (r.pearls && !s.kitchen.pot.left) {
      if (pots) go('清锅')
      if (!s.dry.count) {
        seq('收干珠', '干珠架')
        if (pots < 4) go('订干珠')
      }
      go('珍珠锅')
      for (let i = 0; i < 3; i++) {
        wait(0.25)
        go('珍珠锅')
      }
      wait(18)
      go('珍珠锅')
      wait(1.8)
      go('珍珠锅')
      wait(0.25)
      go('珍珠锅')
      pots++
      assert.equal(s.kitchen.pot.left, 6)
    }
    if (r.milk && !s.kitchen.milk) {
      seq('收奶', '奶架')
      if (!s.dairy.dock.length && n < 23) go('订奶')
      go('鲜奶')
    }
    if (line.sugar && (!s.syrup.left || syrupExpired(s)))
      seq('糖瓶架', '糖泵', '糖瓶架')
    seq('取杯', '标签机')
    const c = s.hands[0]
    assert.equal(c.label.id, o.id)
    if (r.fruit) {
      go('加瓜')
      for (let j = 0; j < 4; j++) {
        wait(0.1)
        go('暴锤')
      }
      assert.equal(c.hits, 4)
    }
    go(1)
    if (s.tea < r.tea) {
      if (s.tea) {
        go('茶阀')
        until(() => !s.open)
      }
      seq('取茶渣', '倒掉', '清洗站')
      if (n > 20) seq('收茶', '茶包', '收茶')
      seq('小茶包', '小茶包', '泡茶')
      until(() => s.steepedAt != null, 15)
      go('泡茶')
    }
    go('茶阀')
    wait((r.tea - c.tea) / 80 - 0.14)
    if (s.open) go('茶阀')
    go(1)
    if (r.milk) {
      go('鲜奶')
      until(() => !c.dose)
    }
    for (let i = 0; i < line.sugar; i++) {
      go('糖泵')
      until(() => !c.dose)
    }
    for (let i = 0; i < r.pearls; i++) go('珍珠锅')
    if (line.ice) go(front ? '加冰' : '制冰机')
    go('封杯')
    if (r.milk)
      for (let i = 0; i < 4; i++) {
        wait(0.23)
        use('摇匀')
      }
    const result = go('出餐')
    assert.equal(s.served, n, result + JSON.stringify(c))
  }
  const finish = s.time
  const reviews = s.book.reviews.filter((r) => r.day === s.day)
  use('清锅')
  resetStations(s)
  use('打烊')
  assert.equal(s.phase, 'closed')
  return { s, quote, finish, reviews, buckets, ...stats(), ledger: s.ledger }
}
