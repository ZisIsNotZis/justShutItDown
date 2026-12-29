import { pathToFileURL } from 'node:url'
import { counter } from '../velvet-fixture.mjs'
import { act, tick, restore } from '../../src/shop.js'
import { guide } from '../../src/guide.js'
import { finishPearls } from '../../src/simulate-prep.js'
import { schedule } from '../../src/pickup.js'
export function doubleMorning({
  first = false,
  stock = 6,
  stand = false,
  spray = false,
  kettle = false,
} = {}) {
  // Finance the starting equipment and ingredients up front. Keep 150
  // yuan for optional stations, labour and supplies after opening prep.
  const s = counter('velvet', 150 + 82 + (first ? 3 : 0) + (kettle ? 78 : 0))
  const use = (id) => act(s, id, 0)
  if (kettle) {
    use('珍珠搅拌器')
    use('珍珠提篮器')
  }
  if (first) {
    use('珍珠锅')
    if (kettle) tick(s, 20.8)
    else {
      for (let i = 0; i < 3; i++) {
        tick(s, 0.25)
        use('珍珠锅')
      }
      tick(s, 18)
      finishPearls(s)
    }
  }
  s.dry.count = s.dry.consigned = stock
  if (stand) use('接杯架')
  if (spray) use('加装洗缸')
  use('上架pearlSlush')
  s.book.people = {
    小区保安: {
      drink: 'pearlSlush',
      ice: true,
      sugar: 1,
      extraPearls: true,
      streak: 3,
      visits: 3,
      reservedFrom: 7,
      back: s.day,
    },
  }
  return s
}
export function runDouble({ dt = 0.31, ...options } = {}) {
  let s = doubleMorning(options)
  if (options.meter) act(s, '计件器', 0)
  if (options.pair)
    s.book.people.一中小周 = { ...s.book.people.小区保安, reservedFrom: 8 }
  if (options.crew) {
    act(s, '请店员', 0)
    act(s, '店员冰袋', 1)
    if (options.refill) act(s, '店员补冰', 1)
    if (options.fruit) act(s, '店员备瓜', 0)
  }
  for (const id of ['接单开关', '接单开关']) act(s, id, 0)
  if (!options.crew) act(s, '打包袋', 0)
  const orders = s.book.queue.map((o) => o.id)
  if (!options.crew && options.liner) {
    // Include the detour from the rack to the rear machine and back to bay A.
    tick(s, 3)
    act(s, '制冰机', 0)
    tick(s, 3.5)
  }
  if (!options.crew) act(s, '甲位', 0)
  tick(s, 2)
  const pots = [],
    events = []
  const margins = new Map()
  let saved = false,
    transferred = 0
  for (
    let i = 0;
    i < 270 * orders.length && s.served < 4 * orders.length;
    i++
  ) {
    if (!s.book.queue.some((o) => orders.includes(o.id))) break
    const [id, line] = guide(s)
    if (events.at(-1) !== line) events.push(line)
    if (options.rework && /^按 [QE] 取出第/.test(line)) {
      act(s, '袋内取放', Number(line.startsWith('按 E')))
      tick(s, dt)
      continue
    }
    if (
      id == null ||
      /等预订客|冲洗中|自动搅打中|等停机自动接杯|自动接料中/.test(line)
    ) {
      tick(s, 0.45)
      continue
    }
    const h = line.startsWith('右键') ? 1 : 0
    if (id === '珍珠锅' && s.kitchen.pot.stage === 'empty')
      pots.push(s.halfPot ? 3 : 6)
    act(s, id, h)
    if (s.kitchen.tray?.landing) {
      transferred++
      if (!saved) {
        s = restore(JSON.parse(JSON.stringify(s)))
        saved = true
      }
    }
    for (const job of schedule(s)) {
      if (!orders.includes(job.order.id) || margins.has(job.order.id)) continue
      margins.set(
        job.order.id,
        Math.min(...s.bays[job.key].cups.map((c) => c.slushUntil - job.at)),
      )
    }
    tick(s, s.open ? 90 / 80 : s.blender.flow ? 1 : dt)
  }
  const margin = margins.get(orders.at(-1))
  return { s, margin, pots, transferred, saved, events }
}

// The margin column is for the last booking only, at its first scheduled check.
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const fruit = process.argv.includes('--fruit'),
    refill = process.argv.includes('--refill'),
    kettle = process.argv.includes('--kettle')
  const pair = process.argv.includes('--pair')
  const crew = process.argv.includes('--crew')
  const liner = process.argv.includes('--liner')
  const rework = process.argv.includes('--rework')
  console.log(
    '起锅 动作秒 交齐/总组 末单排到核单组数 末单冰沙余秒最小值 最大值',
  )
  for (const first of [false, true])
    for (const dt of pair
      ? [0.31, 0.4, 0.55, 0.65, 0.7, 0.75, 0.8, 0.85, 1]
      : [0.25, 0.31, 0.4, 0.55, 0.7, 0.85, 1]) {
      let passed = 0
      const margins = []
      for (const stock of pair ? [6] : [0, 1, 2, 6])
        for (const stand of [false, true])
          for (const spray of [false, true]) {
            const { s, margin } = runDouble({
              stock,
              stand,
              spray,
              first,
              dt,
              liner,
              crew,
              pair,
              fruit,
              refill,
              kettle,
              rework,
            })
            if (s.served === (pair ? 8 : 4)) passed++
            if (Number.isFinite(margin)) margins.push(margin)
          }
      console.log(
        first ? '整锅' : '空锅',
        dt,
        passed + (pair ? '/4' : '/16'),
        margins.length,
        margins.length ? Math.min(...margins).toFixed(2) : '—',
        margins.length ? Math.max(...margins).toFixed(2) : '—',
      )
    }
}
