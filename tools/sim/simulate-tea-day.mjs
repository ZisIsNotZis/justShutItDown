import { teaBreakdown } from '../../src/tea-loss.js'
import { strawStock } from '../../src/straws.js'
import { clipId, clips } from '../../src/labels.js'
import { act, fresh, tick } from '../../src/shop.js'
import { tapPickupRisk } from '../../src/tea-plan.js'
import { pickupRisk, schedule } from '../../src/pickup.js'
import { menu } from '../../src/drinks.js'
import { teaExpired } from '../../src/freshness.js'
import { teaLitres } from '../../src/tea-stock.js'
import { cutoff } from '../../src/day.js'
import { resetStations } from '../../src/simulate-prep.js'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

// Keep the listing and preparation policy constant. The shop generates
// arrivals, deadlines, repeat demand, reviews and costs without overrides.
export function teaDay(day, litres, useTail = true, crew, onClose) {
  const s = fresh()
  s.day = day
  const use = (id, h = 0) => act(s, id, h)
  for (const drink of Object.keys(menu))
    if (drink !== 'jasmine') use('下架' + drink)
  let dryWait = 0,
    servedMl = 0,
    busy = 0
  if (crew) {
    s.money = 300
    s.ledger.opening = 30000
    for (const id of [
      '装备料屏',
      '自动提篮',
      '装预投仓',
      '请备料员',
      '店员备瓜',
      '店员管茶',
    ])
      use(id)
    use('店员管茶', 1)
    if (crew.queue) use('茶单范围', 1)
  }
  use('烧水机')
  use('接单开关')
  const waits = []
  let batches = 0,
    expired = 0
  service: while (s.time < cutoff || s.book.queue.length) {
    const o = s.book.queue.find(
      (o) => !Object.values(s.bays).some((b) => b?.cups[0]?.label.id === o.id),
    )
    if (!o) {
      const next = Math.min(
        s.book.next > s.time ? s.book.next : Infinity,
        schedule(s)[0]?.at ?? Infinity,
      )
      assert.ok(
        next > s.time && Number.isFinite(next),
        JSON.stringify([
          day,
          litres,
          s.time,
          s.book.next,
          s.bays,
          s.book.queue,
        ]),
      )
      tick(s, next - s.time)
      continue
    }
    tick(s, crew?.pace ?? 0.35)
    if (!s.book.queue.includes(o)) continue
    if (s.book.queue.length > 1) busy++
    if (o.riderAt != null) use('打包袋', 1)
    for (let i = 0; i < o.qty; i++) {
      const label = () =>
        use(
          crew
            ? clipId(clips(s).find((c) => c.first.id === o.id).first)
            : '标签机',
        )
      const risk = (crew ? tapPickupRisk : pickupRisk)(
        s,
        { label: { id: o.id, n: i + 1 } },
        s.teaDate,
      )
      if (
        !teaExpired(s) &&
        (risk || (s.tea < 380 && s.teaDate - s.time < 40))
      ) {
        if (s.tea) tick(s, 0.24)
        while (s.tea > 0) {
          const before = s.tea
          tick(s, 0.1)
          use('排茶')
          assert.ok(s.tea < before)
        }
      }
      if (s.tea < 380 || teaExpired(s) || s.teaDate - s.time <= 5) {
        if (s.teaDate > s.time && s.tea >= 380) tick(s, s.teaDate - s.time)
        if (teaExpired(s)) expired += s.tea
        if (s.tea > 0 && !teaExpired(s) && (useTail || s.tea >= 270)) {
          // Top up in the same cup without resetting the earlier deadline.
          use('取杯')
          label()
          use(1)
          use('茶阀')
          tick(s, s.tea / 80 + 0.01)
        }
        if (crew) {
          while (teaExpired(s)) {
            tick(s, 0.1)
            use('排茶')
          }
          const start = s.time
          while (!s.tea && (s.slots[1]?.tea ?? 0) < 355) {
            tick(s, 0.1)
            if (s.time - start > 70)
              throw Error(
                JSON.stringify([
                  s.time,
                  s.prepper.task,
                  s.book.queue.map((o) => [o.id, o.left]),
                  s.loader,
                  s.leaves,
                  s.slots[1],
                  s.bays,
                ]),
              )
          }
          dryWait += s.time - start
        } else {
          if (s.leaves.spent) {
            use('取茶渣')
            use('厨余桶')
            use('清洗站')
            tick(s, 2)
          }
          if (!teaLitres(s.leaves)) {
            use('订茶')
            tick(s, 18)
            use('收茶')
            use('茶包')
          }
          const n = Math.min(litres, teaLitres(s.leaves))
          if (n === 3) use('茶包')
          else for (let j = 0; j < n; j++) use('小茶包')
          use('泡茶')
          assert.equal(s.brew, 8 + Math.max(0, (s.washUntil ?? 0) - s.time))
          tick(s, s.brew)
          use('泡茶')
          batches++
        }
      }
      if (!s.slots[1]) {
        use('取杯')
        label()
        use(1)
      }
      assert.equal(s.slots[1].label.id, o.id)
      if (s.tea) {
        use('茶阀')
        tick(s, (380 - s.slots[1].tea) / 80)
        if (s.open) use('茶阀')
      }
      servedMl += s.slots[1].tea
      use(1)
      if (o.ice) use(s.ice.bin ? '加冰' : '制冰机')
      use('封杯')
      if (crew && s.hands[0].label.void) {
        servedMl -= s.hands[0].tea
        use('倒掉')
        use('清洗站')
        if (s.hands[1]) {
          for (const cup of [...s.hands[1].cups].reverse()) {
            servedMl -= cup.tea
            use('倒掉', 1)
          }
          use('倒掉', 1)
          use('清洗站', 1)
        }
        assert.deepEqual(s.hands, [null, null])
        continue service
      }
      const result = o.riderAt == null ? use('出餐') : use('袋内取放', 1)
      assert.equal(s.hands[0], null, result)
    }
    if (o.riderAt != null) {
      assert.match(use('甲位', 1), /放稳/)
      for (let i = 0; i < o.straws; i++) {
        if (!strawStock(s, '甲位')) use('甲位吸管')
        use('甲位吸管')
      }
      use('甲位封袋')
    } else waits.push(s.time - o.start)
  }
  if (crew) {
    tick(s, 12)
    batches = s.ledger.preloaded?.batches ?? 0
  }
  resetStations(s)
  const close = use('打烊')
  assert.equal(s.phase, 'closed', close)
  onClose?.(s)
  const d = s.history[0]
  const loss = teaBreakdown(d)
  const total = Object.entries(loss).reduce(
    (sum, [k, v]) => (k.endsWith('Expired') ? sum : sum + v),
    0,
  )
  assert.ok(!loss.unknown && Math.abs(total - d.wasteTea) < 1e-6)
  if (crew) assert.ok(Math.abs((loss.drainedExpired || 0) - expired) < 1e-6)
  return {
    day,
    ...(crew
      ? {
          ...crew,
          busy,
          dryWait: +dryWait.toFixed(1),
          servedMl: Math.round(servedMl),
        }
      : { litres, useTail }),
    cups: d.cups,
    batches,
    expired,
    waste: Math.round(d.wasteTea),
    water: d.water,
    drain: Math.round(d.drained || 0),
    net: d.net,
    missed: d.missed,
    errors: d.errors,
    wait:
      Math.round((waits.reduce((a, b) => a + b, 0) / waits.length) * 10) / 10,
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.table(
    [1, 3, 4].flatMap((day) =>
      [1, 2, 3].flatMap((n) =>
        [false, true].map((tail) => teaDay(day, n, tail)),
      ),
    ),
  )
