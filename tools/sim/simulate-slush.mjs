import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { act, tick } from '../../src/shop.js'
import { counter } from '../velvet-fixture.mjs'
import { strokeTime, blendSeconds } from '../../src/blender.js'
import { schedule } from '../../src/pickup.js'
import { bayHint } from '../../src/packing.js'
export function bookedShop(budget) {
  const s = counter('slush', budget)
  const use = (...ids) => ids.forEach((id) => act(s, id, 0))
  s.book.people = {
    小区保安: {
      drink: 'slush',
      ice: true,
      sugar: 1,
      streak: 3,
      visits: 3,
      reservedFrom: 7,
      back: s.day,
    },
  }
  use('接单开关', '接单开关', '打包袋', '甲位')
  assert.equal(s.book.queue[0].qty, 4)
  return s
}
export function booked(
  start,
  { stand = false, late = 0, refill = false, quota = 0 } = {},
) {
  const s = bookedShop(quota ? 240 : undefined)
  const use = (...ids) => ids.forEach((id) => act(s, id, 0))
  if (stand) use('接杯架')
  if (refill) {
    s.ice.bin = 2
    if (quota) {
      use('台上制冰')
      for (let i = 0; i < quota; i++) use('制冰加一')
    }
    use('请店员')
    act(s, '店员补冰', 1)
  }
  const open = s.time
  tick(s, start)
  for (let i = 0; i < 4; i++) {
    use('取杯', '标签机', '加瓜', 1, '茶阀')
    tick(s, 1.875)
    if (s.open) use('茶阀')
    use(1, '糖泵', '加冰', '加冰', '加冰', '搅拌机')
    assert.equal(s.blender.mix.ice, 3)
    tick(s, strokeTime)
    if (stand) use('接杯架')
    tick(s, blendSeconds(s.blender.mix) + late)
    if (stand) {
      if (late < strokeTime) tick(s, strokeTime - late)
      use('接杯架')
    } else {
      use('搅拌机')
      tick(s, strokeTime)
    }
    assert.ok(s.hands[0]?.blended)
    use('封杯', '甲位', '搅拌机')
    tick(s, 2)
  }
  const job = schedule(s)[0]
  const placed = s.bays.甲位.placed
  const first = s.bays.甲位.cups[0]
  const warn = bayHint(s, '甲位')
  tick(s, job.at - s.time + 0.01)
  return {
    start,
    staged: +(placed - open).toFixed(2),
    pickup: +(job.at - open).toFixed(2),
    margin: +(first.slushUntil - job.at).toFixed(2),
    warn,
    cups: s.served,
    errors: s.ledger.errors,
    ice: s.ice.bin,
    moved: s.staff?.iceMoved,
    ...(quota
      ? { made: s.ledger.madeIce, bill: s.ledger.flows.前台制冰水电 }
      : {}),
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.table([1, 10, 11, 15, 30].map(booked))
