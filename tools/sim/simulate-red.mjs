import { spareBench, moveStation } from '../../src/layout.js'
import { closeNow } from '../../src/brew.js'
import { recipe } from '../../src/drinks.js'
import { fresh, act } from '../../src/shop.js'
import { operator } from './simulate-operator.mjs'
import assert from 'node:assert/strict'
export function redRush({
  delegate = false,
  spout = 0,
  freePad = false,
  giveWay = false,
  badge = false,
  bench = null,
  relayPairs = 0,
  reach = 0.35,
  paired = false,
  rolling = false,
  pads = 1,
  dual = false,
  observe,
  returning,
  manual = false,
  limitWater = false,
} = {}) {
  const delay = {},
    work = {},
    trips = []
  let last
  const s = returning ?? fresh()
  if (!returning) {
    s.money = 200
    s.book.off.melon = true
    s.book.off.blackMilk = false
    s.book.people = {
      小区保安: {
        back: s.day,
        reservedFrom: 4,
        drink: 'blackMilk',
        visits: 4,
        streak: 4,
        party: ['blackMilk', 'jasmine', 'latte'].map((drink) => ({
          drink,
          sugar: drink === 'jasmine' ? 0 : 1,
          ice: drink === 'latte',
        })),
      },
    }
  }
  if (bench && bench !== '后台') {
    moveStation(s, bench)
    moveStation(s, '后台')
    assert.equal(s.layout[bench], '后台')
  }
  if (!manual) act(s, '定量阀', 0)
  for (const id of ['请店员', '店员装袋']) act(s, id, 0)
  if (!returning || delegate) {
    act(s, '请备料员', 0)
    assert.ok(s.prepper, '请备料员还差钱')
  }
  act(s, '店员备瓜', 0)
  act(s, '店员奶糖', 1)
  if (bench) act(s,'空台接杯',1)
  if (dual) for (let i = 0; i < 3; i++) act(s, '接杯区域', 0)
  let prepBlocked = 0,
    waiting = 0
  const {
    stats,
    move,
    seq,
    use,
    until: advanceUntil,
  } = operator(
    s,
    1.54,
    (s, d) => {
      const w = s.staff
      observe?.(s, d)
      const task = w.walking ? '走向' + w.task : w.task
      work[task] = (work[task] ?? 0) + d
      if (last !== w.task)
        trips.push([
          +s.time.toFixed(1),
          w.task,
          w.hands.map((c) => c?.label?.n || 0).join('/'),
          w.target,
        ])
      last = w.task
      if (s.prepper?.task === '借过一下！') prepBlocked += d
    },
    reach,
    true,
    true,
  )
  function until(reason, done, limit) {
    const start = s.time
    advanceUntil(done, limit)
    waiting += s.time - start
    delay[reason] = (delay[reason] ?? 0) + s.time - start
  }
  if (returning && delegate) seq('开早订奶', '制冰机', '加冰')
  else if (returning) seq('收奶', '奶架', '订小奶', '制冰机', '加冰')
  use('烧水机')
  if (badge) {
    use('动线屏')
    assert.ok(s.monitor)
  }
  if (limitWater) {
    use('按单烧水')
    assert.equal(s.boiler.limit, 4)
  }
  seq('打包袋', '甲位', '打包袋', '乙位')
  until('water', () => s.boiler.litres >= 4)
  if (spout) use('店员接红茶')
  if (delegate) use('店员红壶')
  else seq('红茶包', '泡红茶')
  seq('茶包', '泡茶')
  until('brew', () => s.steepedAt != null)
  use('泡茶')
  if (!delegate) {
    until('red', () => s.blackPot.ready <= s.time)
    use('泡红茶')
  }
  if (returning && delegate) {
    assert.equal(s.ledger.caseOrders?.milk, 600)
  } else if (returning) {
    until('milk', () => s.dairy.dock.length > 0, 60)
    seq('收奶', '奶架')
  }
  seq('接单开关', '接单开关')
  assert.equal(s.book.queue[0].qty, 12)
  const opened = s.time
  function drop(h) {
    const row = Array.from({ length: pads }, (_, i) => 8 + i)
    until('pad', () => row.some((i) => !s.slots[i]))
    use(
      row.find((i) => !s.slots[i]),
      h,
    )
    assert.equal(s.hands[h], null)
  }
  function finishValve() {
    const c = s.slots[1]
    const target = recipe(c.label).tea
    until('valve', () => !s.open || (manual && closeNow(s, c.tea, target)))
    if (manual && s.open) use('茶阀')
  }
  const stop = rolling ? 4 : 12
  for (let i = 0; i < stop; i++) {
    if (i < 4 && paired) {
      use('取杯')
      use('取杯', 1)
      use('双贴卷')
    } else seq('取杯', '标签机')
    const c = s.hands[0]
    assert.ok(c?.label, '杯签' + i)
    if (i < 4) {
      if (!(spout & (i < 2 ? 1 : 2))) {
        until('red', () => s.blackPot?.until)
        if (paired) {
          use('双杯红茶')
          until('dose', () => s.hands.every((x) => !x.dose))
          assert.equal(s.hands[1].tea, 250)
        } else {
          use('接红茶')
          until('dose', () => !c.dose)
        }
        assert.equal(c.tea, 250)
      }
      if (paired && bench && (relayPairs & (i < 2 ? 1 : 2))) {
        const places = spareBench(s)
        for (const h of [1,0]) {
          until('pad', () => places.some(p => !s.slots[p]))
          use(places.find(p => !s.slots[p]),h)
          assert.equal(s.hands[h],null)
        }
        i++
        continue
      }
      if (paired) {
        if (freePad) drop(1)
        else {
          if (giveWay && s.slots[9]) {
            until('pad', () => !s.slots[9] ||
              (s.staff.task === '借过一下！' && s.staff.target === '接红茶'))
            if (s.slots[9]) move(-0.9, 1.28)
          }
          until('pad', () => !s.slots[9])
          use(9, 1)
        }
        i++
      }
    } else {
      use(1)
      use('茶阀')
      finishValve()
      use(1)
      assert.ok(c.tea)
    }
    drop(0)
  }
  if (rolling) {
    // One cup in the valve, the other hand stages the following ticket.
    const label = (h) => {
      use('取杯', h)
      use('标签机', h)
      assert.ok(s.hands[h]?.label)
    }
    const start = (h) => {
      use(1, h)
      use('茶阀', h)
      assert.ok(s.open)
    }
    label(0)
    start(0)
    for (let i = 4; i < 12; i++) {
      const h = i % 2
      if (i < 11) label(1 - h)
      move(0)
      finishValve()
      use(1, h)
      assert.ok(s.hands[h].tea)
      // The trip to a free pad and back can exceed a short latte pour.
      const next = s.hands[1 - h]
      const short = next && manual && recipe(next.label).milk
      if (next && !short) start(1 - h)
      drop(h)
      if (short) start(1 - h)
    }
  }
  const staged = s.time
  move(-1.5)
  until('handoff', () => s.served === 12, 75)
  return {
    work,
    trips,
    staffWalk: s.staff.walked,
    spout,
    freePad,
    staffRedMl: s.ledger.staffRedMl || 0,
    delegate,
    reach,
    ...stats(),
    opened,
    staged,
    time: s.time,
    paired,
    rolling,
    pads,
    dual,
    waiting,
    delay,
    prepBlocked,
    waste: s.ledger.wasteTea || 0,
    errors: s.ledger.errors,
    lifted: s.prepper?.redLifts || 0,
    served: s.served,
    tea: s.tea,
    red: s.blackPot.ml,
    sales: s.ledger.flows.售茶,
  }
}

// Vary the distance short of the station centre at which the operator stops.
// All runs use identical collision, interaction range and outlet timing rules.
if (import.meta.main) {
  const cases = [
    {},
    { delegate: true },
    { delegate: true, paired: true },
    { delegate: true, paired: true, rolling: true },
    { delegate: true, paired: true, rolling: true, pads: 3 },
    { delegate: true, paired: true, rolling: true, pads: 5 },
    { delegate: true, paired: true, rolling: true, pads: 5, dual: true },
  ]
  for (const reach of [0, 0.35, 0.75, 1.25])
    for (const config of cases) {
      const result = redRush({ ...config, reach })
      assert.equal(result.served, 12)
      assert.equal(result.sales, 9200)
      assert.equal(result.errors + result.waste, 0)
      if (!process.argv.includes('--trace')) delete result.trips
      console.log(JSON.stringify(result))
    }
}

// Capture real cups, materials and scheduled collections. Tests can interrupt
// one step without synthesizing a second copy of the order or its labels.
export function redHandoffs() {
  const snapshots = {}
  redRush({
    delegate: true,
    paired: true,
    rolling: true,
    pads: 5,
    dual: true,
    observe(s) {
      const w = s.staff
      const save = (key) => {
        snapshots[key] ??= structuredClone(s)
      }
      if (
        w.task === '等满袋核完' &&
        s.slots.slice(8, 13).filter((c) => c?.label).length === 4
      )
        save('full')
      if (w.hands[1]?.label?.n === 9 && w.hands[1]?.dose) save('pour')
      if (w.task === '开鲜奶' && s.served === 8 && !w.hands.some(Boolean))
        save('open')
      if (w.hands[1]?.label?.n === 11 && w.hands[0]?.label?.n === 12)
        save('pair')
    },
  })
  return snapshots
}
