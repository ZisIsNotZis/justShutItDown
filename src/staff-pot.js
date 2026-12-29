import { recipe, itemFor } from './drinks.js'
import { pearlGap } from './staff-dry.js'
import { scoopsPerBag, dryMoving } from './pearl-stock.js'

// A hundred tickets on the roll don't mean the last topping is needed yet.
// Watch the next bag in ticket order, plus cups already in production.
function nearPearls(s, orders) {
  for (const o of orders) {
    if (!o.items) {
      if (recipe(o).pearls) return true
      continue
    }
    let left = 4
    for (const l of o.items) {
      if (l.done) continue
      if (recipe(l).pearls) return true
      if (!--left) break
    }
  }
  for (const c of [
    ...s.hands,
    ...(s.partner?.hands ?? []),
    ...s.slots,
    ...(s.staff?.hands ?? []),
  ]) {
    if (!c?.label || c.label.void || c.lid || c.stale || c.tainted) continue
    const o = orders.find((o) => o.id === c.label.id)
    const line = o && itemFor(o, c.label.n)
    if (line && !line.done && recipe(line).pearls > (c.pearls || 0)) return true
  }
  return false
}
export function potNeed(s) {
  const near = s.book.queue.filter(
    (o) =>
      o.left &&
      o.due > s.time &&
      (o.pickupAt ?? o.riderAt ?? 0) <= s.time + 200,
  )
  if (!near.length || !nearPearls(s, near)) return 0
  const gap = pearlGap(s, 0, near)
  if (gap <= 0) return 0
  return gap <= scoopsPerBag || s.dry.count === 1 ? 1 : 2
}
export function potJob(s, w) {
  if (
    !w?.active ||
    !w.potDuty ||
    s.cartons?.珍珠锅 ||
    w.hands.some(Boolean) ||
    w.dirty.some(Boolean)
  )
    return
  const p = s.kitchen.pot
  if (p.stage === 'boiling' && !s.stirrer && p.stirs < 3)
    return ['搅开珍珠', '珍珠锅', 0]
  if (p.stage === 'drain' && !s.pearlLift) return ['提篮沥水', '珍珠锅', 0]
  if (p.stage === 'coating' && !s.stirrer) return ['珍珠拌糖', '珍珠拌糖', 0]
  if (!['dirty', 'expired', 'clumped', 'empty'].includes(p.stage)) return
  const n = potNeed(s)
  if (!n) return
  if (p.stage !== 'empty') {
    if (s.staff?.task === '舀珍珠' && s.staff.progress) return
    return ['清锅续煮', '清锅', 0]
  }
  if (!s.dry.count || !s.boiler.on || s.boiler.litres < n) return
  if (!!s.halfPot !== (n === 1)) return ['选珍珠份量', '珍珠份量', 0]
  return ['开珍珠锅', '珍珠锅', 0]
}
export function potCall(s, w) {
  if (!w?.active || !w.potDuty) return ''
  if (
    w.task === '借过一下！' &&
    ['清锅', '珍珠锅', '珍珠份量', '珍珠拌糖'].includes(w.target)
  )
    return '锅前让一下，我来煮珍珠！'
  if (s.kitchen.pot.stage !== 'empty') return ''
  const n = potNeed(s)
  if (!n) return ''
  if (s.cartons?.珍珠锅) return '锅还在纸箱里呢！'
  if (!s.dry.count && s.dry.eta === null && !w.dryDuty && !dryMoving(s))
    return '干珠用完了，锅底下订一盒！'
  if (!s.boiler.on) return '后面等着煮珍珠，前面开一下烧水机！'
  if (s.boiler.hold && s.boiler.litres < n) return '珍珠锅缺热水，恢复补水！'
  return ''
}
