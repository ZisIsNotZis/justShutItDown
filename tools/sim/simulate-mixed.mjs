import assert from 'node:assert/strict'
import { earnParty } from './simulate-party.mjs'
import { operator } from './simulate-operator.mjs'
import { recipe } from '../../src/drinks.js'
import { washSeconds, chopInterval } from '../../src/melon.js'
export function shift({
  reserve = false,
  queue = false,
  dual = false,
  route = 'single',
  stand = 1.72,
} = {}) {
  const s = earnParty()
  if (reserve) {
    s.money += 200
    s.ledger.opening += 20000
  }
  let pairs = 0,
    both = false,
    staffIdle = 0
  const { wait, seq, use, until, move, stats } = operator(
    s,
    stand,
    ({ staff }, dt) => {
      if (!staff) return
      const now = staff.hands.every((c) => c?.label)
      if (now && !both) pairs++
      both = now
      if (staff.task === '候单') staffIdle += dt
    },
  )
  seq('烧水机', '订瓜', '订茶')
  until(() => s.supply.eta === 0)
  seq('收货', '取瓜', '取瓜', '洗瓜')
  wait(washSeconds)
  seq('洗瓜', '切瓜')
  for (let i = 0; i < 7; i++) {
    wait(chopInterval - 0.14)
    use('切瓜')
  }
  assert.equal(s.melon, 5)
  seq(
    '茶包',
    '泡茶',
    '上架melon',
    '上架jasmine',
    '糖瓶架',
    '糖泵',
    '糖瓶架',
    '鲜奶',
    '制冰机',
    '加冰',
  )
  until(() => s.steepedAt != null)
  seq(
    '泡茶',
    '取茶渣',
    '倒掉',
    '清洗站',
    '定量阀',
    '请店员',
    '店员装袋',
    '店员奶糖',
  )
  if (dual) seq('接杯区域', '接杯区域', '接杯区域')
  assert.ok(s.auto && s.staff?.dairy)
  seq('打包袋', '甲位', '打包袋', '乙位')
  until(() => s.leaves.eta === 0)
  seq('收茶', '茶包')
  assert.equal(s.leaves.packets, 5)
  if (reserve) {
    seq('装备料屏', '备茶桶', '备桶提篮器', '空桶自补')
  }
  if (reserve === 'crew') {
    seq('请备料员', '店员备瓜')
    use('备桶提篮器', 1)
    if (queue) use('茶单范围', 1)
    assert.ok(s.prepper.teaReserve)
  }
  seq('接单开关', '接单开关')
  const start = s.ledger.opened
  staffIdle = 0
  const before = stats(),
    staffStart = s.staff.walked
  if (reserve === 'manual') seq('小茶包', '备茶桶')
  const prep = (h) => {
    use('取杯', h)
    use('标签机', h)
    const c = s.hands[h]
    assert.ok(c.label)
    if (recipe(c.label).fruit) {
      use('加瓜', h)
      for (let j = 0; j < 4; j++) {
        if (j) wait(0.1)
        use('暴锤', h)
      }
      assert.equal(c.hits, 4)
    }
  }
  let valveWait = 0
  const startPour = (h) => {
    const cup = s.hands[h]
    use(1, h)
    use('茶阀', h)
    return cup
  }
  const take = (h, cup) => {
    move(0)
    const at = s.time
    until(() => !s.open, 6)
    valveWait += s.time - at
    use(1, h)
    assert.equal(s.hands[h], cup)
    assert.ok(Math.abs(cup.tea - recipe(cup.label).tea) < 1e-6)
  }
  function drop(n, first = 0) {
    const empty = () => [8, 9, 10, 11, 12].filter((i) => !s.slots[i])
    until(() => empty().length >= n)
    const ids = empty()
    for (let i = 0; i < n; i++) use(ids[i], first + i)
  }
  for (let i = 0; i < 13;) {
    if (i === 10 && !reserve) {
      assert.ok(s.tea < 0.001)
      seq('小茶包', '泡茶')
      until(() => s.steepedAt != null)
      use('泡茶')
    }
    if (route === 'rolling') {
      const stop = i === 0 ? 10 : 13
      let h = 0
      prep(h)
      let cup = startPour(h)
      while (++i < stop) {
        prep(1 - h)
        take(h, cup)
        cup = startPour(1 - h)
        drop(1, h)
        h = 1 - h
      }
      take(h, cup)
      drop(1, h)
      continue
    }
    const n = route !== 'single' && [1, 3, 5, 7, 11].includes(i) ? 2 : 1
    if (n === 2 && route === 'overlap') {
      prep(0)
      const first = startPour(0)
      prep(1)
      take(0, first)
      take(1, startPour(1))
    } else {
      for (let h = 0; h < n; h++) prep(h)
      for (let h = 0; h < n; h++) take(h, startPour(h))
    }
    drop(n)
    i += n
  }
  const last = s.time
  move(-1.5)
  until(() => s.served === 13, 50)
  assert.equal(s.staff.packed, 12)
  assert.equal(s.ledger.flows.售茶, 8700)
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.ledger.missed, 0)
  assert.equal(s.melon, 0)
  assert.ok(Math.abs(s.tea - 100) < 0.001)
  const result = {
    ...(reserve
      ? { reserve: s.prepper?.reserveLitres, feed: s.ledger.autoTea, queue }
      : {}),
    dual,
    route,
    stand,
    open: start,
    seconds: s.time - start,
    tail: s.time - last,
    walk: stats().walked - before.walked,
    staff: s.staff.walked - staffStart,
    pairs,
    blocked: stats().blocked - before.blocked,
    staffIdle,
    valveWait,
  }
  const closeStart = s.time
  seq(
    '烧水机',
    ...(reserve === 'crew' ? [] : [reserve ? '备桶取渣' : '取茶渣', '倒掉']),
    '清果皮',
    '扎袋',
    '厨余桶',
    '清洗站',
    '糖泵',
    '洗糖嘴',
    '撤冰清洗',
    ...(s.clean.scoop === 'dirty' ? ['加瓜', '清洗站'] : []),
    '捣棒',
    '清洗站',
    '抹布',
  )
  for (const [id, key] of [
    ['暴锤', 'bench'],
    ['切瓜', 'board'],
  ]) {
    for (let n = 0; n < 12 && s.clean[key]; n++) {
      if (s.clean.cloth === 12) use('清洗站')
      use(id)
    }
  }
  use('抹布')
  if (s.clean.hands[0]) use('清洗站')
  const closed = use('打烊')
  result.cleanup = s.time - closeStart
  assert.equal(s.phase, 'closed', closed)
  return Object.fromEntries(
    Object.entries(result).map(([k, v]) => [
      k,
      typeof v === 'number' ? +v.toFixed(2) : v,
    ]),
  )
}
