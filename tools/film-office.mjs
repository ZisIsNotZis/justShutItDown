import { spareRolls } from '../src/film.js'
import { resetStations } from '../src/simulate-prep.js'
import { earned, open } from './sim/simulate-office.mjs'
import { act, tick, restore } from '../src/shop.js'
import assert from 'node:assert/strict'
export function party({
  pads = [11, 12],
  paired = true,
  gap = 0.4,
  maker = false,
  packs = true,
  save = false,
  spare = true,
  stockAhead = false,
} = {}) {
  let s = earned()
  open(s)
  act(s, '收备料款' + s.book.queue[0].id, 0)
  if (maker) act(s, '台上制冰', 0)
  for (const id of ['摇茶机', '装压盖', '改装封膜', '请店员', '店员装袋'])
    act(s, id, 0)
  if (paired) for (let i = 0; i < 3; i++) act(s, '接杯区域', 0)
  const take = () => act(s, '压盖开关', 1)
  for (const bin of ['左盖仓', '右盖仓']) {
    take()
    act(s, bin, 1)
  }
  if (stockAhead) {
    for (let i = 0; i < 2; i++) {
      act(s, '另买卷膜', 1)
      take()
    }
    assert.equal(spareRolls(s.shaker.feed.film), 2)
  }
  let pairs = 0,
    carrying = false,
    iceWait = 0,
    staged = 0,
    n = 0,
    next = 0,
    reloads = 0
  const start = s.time
  for (let i = 0; i < 12000 && s.served < 100; i++) {
    if (
      save &&
      s.staff.hands[1]?.tool === '卷膜' &&
      reloads === (s.staff.filmLoads || 0)
    ) {
      s = restore(JSON.parse(JSON.stringify(s)))
      reloads++
    }
    const together = s.staff.hands.every((c) => c?.film)
    if (together && !carrying) pairs++
    carrying = together
    const feed = s.shaker.feed
    if (
      !stockAhead && spare &&
      !feed.film.spare &&
      !s.staff.hands.some((c) => c?.tool === '卷膜') &&
      s.ledger.filmRolls < 4
    ) {
      take()
      take()
    }
    const pad = pads.find((j) => !s.slots[j])
    if (n < 100 && pad != null && i >= next) {
      if (!s.ice.bin) {
        if (!s.ice.reserve) {
          iceWait++
          tick(s, 0.1)
          continue
        }
        act(s, '制冰机', 0)
        act(s, '加冰', 0)
      }
      if (packs && !s.cupStock) {
        act(s, '整包杯', 0)
        act(s, '整包杯', 0)
      }
      act(s, '取杯', 0)
      if (!s.hands[0]) {
        tick(s, 0.1)
        continue
      }
      Object.assign(s.hands[0], {
        tea: 300,
        fruit: true,
        hits: 4,
        until: s.time + 150,
      })
      act(s, '标签机', 0)
      assert.equal(s.hands[0].label.n, ++n)
      act(s, '加冰', 0)
      assert.ok(s.hands[0].ice)
      act(s, pad, 0)
      staged = s.time - start
      assert.ok(!s.hands[0])
      next = i + Math.round(gap * 10)
    }
    tick(s, 0.1)
  }
  assert.equal(s.served, 100)
  assert.equal(s.staff.packed, 100)
  assert.equal(s.ledger.errors, 0)
  assert.equal(s.ledger.missed, 0)
  assert.equal(s.ledger.flows.售茶, 70000)
  assert.equal(Object.values(s.ledger.groups)[0].bags, 25)
  const result = {
    pairs,
    maker,
    iceWait: iceWait / 10,
    staged: +staged.toFixed(1),
    made: s.ledger.madeIce,
    pads: pads.join('/'),
    gap,
    paired,
    seconds: +(s.time - start).toFixed(1),
    served: s.served,
    films: s.ledger.filmCups || 0,
    loaded: s.staff.filmLoads || 0,
    rolls: s.ledger.filmRolls,
    task: s.staff.task,
    reloads,
    bags: Object.values(s.ledger.groups)[0]?.bags,
  }
  resetStations(s)
  const msg = act(s, '打烊', 0)
  assert.equal(s.phase, 'closed', msg)
  const d = s.history[0]
  assert.equal(d.staffFilmLoads || 0, result.loaded)
  assert.equal(d.filmRolls, result.rolls)
  assert.equal(d.filmCups || 0, result.films)
  const feed = s.shaker.feed
  assert.equal(
    d.filmRolls * 25,
    result.films + feed[11] + feed[12] + spareRolls(feed.film) * 25,
  )
  act(s, '次日', 0)
  assert.equal(s.day, d.day + 1)
  assert.equal(s.shaker.feed.film.used, result.films)
  return result
}
if (import.meta.main)
  console.table(
    [false, true].flatMap((maker) =>
      [
        [11, 12],
        [11, 12, 8, 9, 10],
        [8, 9, 10],
      ].flatMap((pads) =>
        [true, false].map((paired) =>
          party({ maker, pads, paired, save: true }),
        ),
      ),
    ),
  )
