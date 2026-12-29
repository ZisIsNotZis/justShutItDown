import { rackFull } from '../../src/cardboard.js'
import { syrupExpired } from '../../src/syrup.js'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { fresh, restore, act, tick } from '../../src/shop.js'
import { menu } from '../../src/drinks.js'
import { resetStations } from '../../src/simulate-prep.js'
import { teaExpired, fruitExpired } from '../../src/freshness.js'
import { teaLitres } from '../../src/tea-stock.js'
import { strokeTime } from '../../src/blender.js'

// Isolate the fruit-milk counter. Leave visits, patience, repeat business,
// deliveries, expenses and spoilage to the shop clock.
export function week(
  route,
  stop = 360,
  suggest = false,
  seed,
  {
    early = [],
    stats = {},
    sprayer = false,
    plaque,
    days = 7,
    smallTail = false,
  } = {},
) {
  assert.ok(['pink', 'both', 'velvet'].includes(route))
  let s = fresh()
  if (plaque) s.calls.plaque = structuredClone(plaque)
  if (seed != null) s.book.seed = seed
  s.money = 130
  s.ledger.opening = 13000
  const use = (id, h = 0) => act(s, id, h)
  const wait = (t) => {
    if (s.book.accepting && s.time < stop && s.time + t >= stop) {
      const toStop = stop - s.time
      tick(s, toStop)
      use('接单开关')
      t -= toStop
    }
    if (t > 0) tick(s, t)
  }
  function receive(key, seconds) {
    assert.ok(seconds != null && seconds >= 0, key)
    stats[key] = (stats[key] ?? 0) + seconds
    wait(seconds)
  }
  const seq = (...ids) => {
    for (const k of ids) use(k)
  }
  if (route !== 'pink') use('搅拌机')
  if (sprayer) use('加装洗缸')
  for (const k of Object.keys(menu))
    if (k !== 'velvet' && (k !== 'pink' || route === 'velvet')) use('下架' + k)
  if (suggest) use('推荐sunset')
  for (let day = 1; day <= days; day++) {
    use('接单开关')
    let guard = 0
    while (s.book.accepting || s.book.queue.length) {
      assert.ok(
        ++guard < 500,
        JSON.stringify([s.day, s.time, s.money, s.dairy, s.book.queue[0]]),
      )
      if (s.time >= stop && s.book.accepting) use('接单开关')
      const o = s.book.queue[0]
      if (!o) {
        if (!s.book.accepting) break
        wait(Math.max(0.001, Math.min(stop, s.book.next) - s.time))
        continue
      }
      assert.ok(['pink', 'velvet'].includes(o.drink))
      wait(0.4)
      // Place missing orders together, without opening any packages early.
      if (early.includes('parallel')) {
        if (
          !s.supply.stock &&
          s.supply.eta === null &&
          !s.fruitDates.some((t) => t > s.time + 15)
        )
          use('订瓜')
        if (
          !teaLitres(s.leaves) &&
          s.leaves.eta === null &&
          (s.tea < 150 || s.teaDate < s.time + 42)
        )
          use('订茶')
        if (
          !s.dairy.shelf.length &&
          !s.dairy.dock.length &&
          s.dairy.eta === null &&
          (!s.kitchen.milk || s.kitchen.milkUntil < s.time + 15)
        )
          use('订奶')
      }
      if (
        s.kitchen.milk &&
        s.kitchen.milkUntil > s.time &&
        s.kitchen.milkUntil < s.time + 15
      )
        wait(s.kitchen.milkUntil - s.time + 0.01)
      if (!s.kitchen.milk || s.time >= s.kitchen.milkUntil) {
        use('奶架')
        if (!s.dairy.shelf.length) {
          if (s.dairy.dock[0]?.through < s.day) use('收奶')
          if (!s.dairy.dock.length) {
            if (s.dairy.eta === null) use('订奶')
            receive('milk', s.dairy.eta)
          }
          seq('收奶', '奶架')
        }
        use('鲜奶')
        if (
          early.includes('milk') &&
          !s.dairy.shelf.length &&
          !s.dairy.dock.length &&
          s.dairy.eta === null
        )
          use('订奶')
      }
      if (!s.tea || teaExpired(s) || s.tea < 150 || s.teaDate < s.time + 42) {
        while (s.tea >= 270 && !teaExpired(s)) {
          wait(0.1)
          use('排茶')
        }
        if (s.leaves.spent) {
          seq('取茶渣', '厨余桶', '清洗站')
          wait(2)
        }
        if (!s.boiler.on) use('烧水机')
        if (!s.boiler.litres) wait(2)
        if (!teaLitres(s.leaves)) {
          if (s.leaves.eta === null) use('订茶')
          receive('tea', s.leaves.eta)
          seq('收茶', '茶包')
        }
        seq('小茶包', '泡茶')
        if (
          early.includes('tea') &&
          !teaLitres(s.leaves) &&
          s.leaves.eta === null
        )
          use('订茶')
        wait(Math.max(8, s.brew))
        use('泡茶')
      }
      if (s.fruitDates[0] > s.time && s.fruitDates[0] < s.time + 15)
        wait(s.fruitDates[0] - s.time + 0.01)
      if (fruitExpired(s)) use('加瓜')
      if (!s.melon) {
        // Use only information visible to a player. Do not look ahead
        // at future arrivals or replace a melon already on the shelf.
        const mini =
          smallTail &&
          !s.supply.stock &&
          s.supply.eta === null &&
          s.time >= stop - 60 &&
          s.book.queue.reduce((n, order) => n + order.left, 0) <= 2 &&
          s.money >= 2.5
        if (mini) {
          use('订小瓜')
          receive('fruit', s.supply.mini.eta)
        } else if (!s.supply.stock) {
          if (s.supply.eta === null) use('订瓜')
          receive('fruit', s.supply.eta)
          if (rackFull(s)) {
            seq('旧纸板', '收货', '清洗站')
            wait(2)
          }
          seq('收货', '入筐')
        }
        seq(mini ? '取小瓜' : '取瓜', '洗瓜')
        if (s.clean.scoop === 'dirty') seq('加瓜', '清洗站')
        if (early.includes('fruit') && !s.supply.stock && s.supply.eta === null)
          use('订瓜')
        wait(1.61)
        seq('洗瓜', '切瓜')
        for (let j = 0; j < (mini ? 4 : 7); j++) {
          wait(0.23)
          use('切瓜')
        }
        seq('清果皮', '扎袋', '厨余桶', '清洗站')
      }
      if (o.drink === 'pink' && s.clean.rod && s.time + 1 >= s.clean.rodUntil) {
        seq('捣棒', '清洗站')
        wait(2.4)
      }
      if (
        s.book.queue[0] !== o ||
        s.kitchen.milkUntil < s.time + 10 ||
        s.teaDate < s.time + 10 ||
        s.fruitDates[0] < s.time + 10
      )
        continue

      // Avoid starting a doomed cup. Let the real clock record the missed order.
      const needed =
        1.875 + (o.drink === 'velvet' ? strokeTime * 2 + 3 : 4 * (0.22 + 0.24))
      if (o.due <= s.time + needed) {
        wait(o.due - s.time + 0.001)
        continue
      }
      if (!s.ice.bin) seq('制冰机', '加冰')
      if (s.clean.scoop === 'dirty' && s.clean.scoopUntil <= s.time + 2) {
        seq('加瓜', '清洗站')
        if (s.clean.scoopWash) wait(s.clean.scoopWash)
      }
      seq('取杯', '标签机', '加瓜')
      const c = s.hands[0]
      assert.ok(c?.fruit, JSON.stringify([s.prep, s.supply, s.clean.hands]))
      assert.equal(
        c?.label?.id,
        o.id,
        JSON.stringify([
          s.time,
          s.day,
          s.book.queue.map((k) => [k.id, k.drink, k.left, k.due]),
          c.label,
          s.printer.roll,
        ]),
      )
      if (o.drink === 'pink')
        for (let j = 0; j < 4; j++) {
          use('暴锤')
          wait(0.22)
        }
      seq(1, '茶阀')
      wait(1.875)
      if (s.open) use('茶阀')
      seq(1, '鲜奶')
      for (let j = 0; j < o.sugar; j++) {
        if (!s.syrup.left || syrupExpired(s))
          for (const id of ['糖瓶架', '糖泵', '糖瓶架']) use(id, 1)
        use('糖泵')
      }
      if (o.ice) use('加冰')
      if (o.drink === 'velvet') {
        use('搅拌机')
        wait(strokeTime + 3)
        use('搅拌机')
        wait(strokeTime)
        if (!s.blender.sprayer) use('搅拌机', 1)
        use('封杯')
      } else {
        use('封杯')
        for (let j = 0; j < 4; j++) {
          wait(0.24)
          use('摇匀')
        }
      }
      if (o.pickupAt > s.time) wait(o.pickupAt - s.time)
      const result = use('出餐')
      assert.equal(
        s.hands[0],
        null,
        JSON.stringify([
          day,
          s.time,
          result,
          s.hands[0],
          s.kitchen.milk,
          s.tea,
          o,
        ]),
      )
    }
    resetStations(s)
    wait(2)
    const result = use('打烊')
    assert.equal(s.phase, 'closed', result)
    if (day < days) {
      use('次日')
      s = restore(JSON.parse(JSON.stringify(s)))
    }
  }
  return s
}

export function compare(stop) {
  const rows = []
  for (const route of ['pink', 'both', 'velvet']) {
    const s = week(route, stop)
    let operating = 0,
      balance = 0,
      qty = 0
    for (const d of s.history.toReversed()) {
      operating += d.net
      balance += d.net + (d.flows.设备 ?? 0)
      qty += d.cups
      rows.push({
        stop,
        route,
        day: d.day,
        qty,
        velvet: d.blender?.sold ?? 0,
        sales: d.blender?.sales ?? 0,
        operating,
        balance,
        closing: d.closing,
      })
    }
  }
  const baseline = rows.filter((r) => r.route === 'pink')
  for (const row of rows)
    row.delta = row.balance - baseline[row.day - 1].balance
  return rows
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (process.argv.includes('--suggest')) {
    const rows = []
    for (const route of ['pink', 'both'])
      for (const stop of [240, 360, 540])
        for (const recommend of [false, true]) {
          const s = week(route, stop, recommend)
          const sum = (f) => s.history.reduce((a, d) => a + f(d), 0)
          rows.push({
            route,
            stop,
            recommend,
            cups: sum((d) => d.cups),
            accepted: sum((d) => d.suggestions?.['sunset>pink']?.sold ?? 0),
            refused: sum((d) => d.suggestions?.['sunset>pink']?.taste ?? 0),
            net: sum((d) => d.net),
            missed: sum((d) => d.missed),
            errors: sum((d) => d.errors),
          })
        }
    console.table(rows)
  } else console.table([240, 360, 540].flatMap(compare))
}
