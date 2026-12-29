import { fresh, act, tick, restore } from '../../src/shop.js'
import { cup } from '../../src/prep.js'
import assert from 'node:assert/strict'
export function line({
  qty = 30,
  pads = [8, 9, 10],
  gap = 0.4,
  paired = false,
  dual = false,
  spare = true,
  save = false,
} = {}) {
  let s = fresh()
  s.money = 400
  s.ledger.opening = 40000
  for (const id of [
    '摇茶机',
    '装压盖',
    '改装封膜',
    '请店员',
    '接单开关',
    '接单开关',
  ])
    act(s, id, 0)
  if (paired) for (let i = 0; i < 3; i++) act(s, '接杯区域', 0)
  const o = s.book.queue[0]
  Object.assign(o, {
    drink: 'latte',
    sugar: 1,
    ice: false,
    qty,
    left: qty,
    due: 650,
  })
  s.printer.roll = []
  const take = () => act(s, '压盖开关', 1)
  take()
  act(s, '左盖仓', 1)
  if (dual) {
    take()
    act(s, '右盖仓', 1)
  }
  let n = 0,
    next = 0,
    reloads = 0

  for (let i = 0; i < 6500 && s.served < qty; i++) {
    const feed = s.shaker.feed
    if (
      spare &&
      !feed.film.spare &&
      !s.staff.hands[1]?.tool &&
      s.ledger.filmRolls < Math.ceil(qty / 25)
    ) {
      take()
      take()
    }
    const pad = pads.find((j) => !s.slots[j])
    if (n < qty && pad != null && i >= next) {
      s.hands[0] = {
        ...cup(),
        tea: 220,
        milk: 130,
        sugar: 1,
        until: s.time + 90,
        label: { id: o.id, n: ++n, qty, drink: 'latte', sugar: 1, ice: false },
      }
      act(s, pad, 0)
      assert.ok(!s.hands[0])
      next = i + Math.round(gap * 10)
    }
    tick(s, 0.1)
    if (
      save &&
      s.staff.hands[1]?.tool === '卷膜' &&
      reloads === (s.staff.filmLoads || 0)
    ) {
      s = restore(JSON.parse(JSON.stringify(s)))
      reloads++
    }
  }
  assert.equal(s.served, qty)
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.ledger.missed, 0)
  const feed = s.shaker.feed
  assert.equal(
    s.ledger.filmRolls * 25,
    (s.ledger.filmCups || 0) +
      feed[11] +
      feed[12] +
      Number(feed.film.spare) * 25,
  )
  return {
    qty,
    pads: pads.join('/'),
    gap,
    paired,
    dual,
    spare,
    seconds: +s.time.toFixed(1),
    served: s.served,
    films: s.ledger.filmCups || 0,
    loaded: s.staff.filmLoads || 0,
    rolls: s.ledger.filmRolls,
    reloads,
  }
}
if (import.meta.main)
  console.table(
    [[11, 12], [11, 12, 8, 9, 10], [8, 9, 10], [11, 8, 9], [11]].flatMap(
      (pads) =>
        [false, true].flatMap((paired) =>
          [true, false].map((dual) => line({ qty: 100, paired, pads, dual })),
        ),
    ),
  )
