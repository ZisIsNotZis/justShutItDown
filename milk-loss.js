import { cartonMl, milkPrice, smallMilkPrice } from './milk-lots.js'
// Track ml at the point of disposal. Opening, dispensing and dating stock
// are transfers, never losses. The cash ledger is independent.
const reasons = {
  expired: '整盒过期',
  warm: '离柜超时',
  replaced: '开封到期换盒',
  drained: '手动撤奶',
  closing: '收班开封余奶',
  jug: '洗壶余奶',
  blender: '清缸余奶',
  cup: '杯中倒掉',
  splash: '暴锤溅出',
}

export function loseMilk(ledger, reason, ml) {
  ledger.wasteMilk = (ledger.wasteMilk || 0) + ml
  if (!ml) return
  const losses = (ledger.milkLoss ??= {})
  losses[reason] = (losses[reason] || 0) + ml
}

export function emptyOpenMilk(s, reason) {
  const { milk, openedMl } = s.kitchen
  loseMilk(s.ledger, reason, milk)
  if (milk && openedMl && milk >= openedMl / 2 && openedMl === cartonMl) {
    s.ledger.halfLeft = (s.ledger.halfLeft || 0) + 1
  }
}

function volume(ml) {
  return ml < 0.5 ? '不足 1 ml' : Math.round(ml) + ' ml'
}

// Older receipts only itemised manual drains. Preserve their known
// amounts even when the week also contains fully itemised days.
export function milkBreakdown(d) {
  const items = { ...d.milkLoss }
  if (d.milkLots?.drainedMl) items.drained = d.milkLots.drainedMl
  return items
}

export function showMilkLoss(d, add, line) {
  if (!d.wasteMilk) return
  const items = milkBreakdown(d)
  let rest = d.wasteMilk
  for (const [key, label] of Object.entries(reasons)) {
    const ml = items[key]
    if (!ml) continue
    line('　' + label, volume(ml))
    rest -= ml
  }
  if (rest > 1e-6) line('　未分项弃奶', volume(rest))
  if (d.halfLeft)
    add(
      'small',
      '有 ' +
        d.halfLeft +
        ' 盒大奶倒了至少一半。没单先别开。尾单用奶不超过 ' +
        cartonMl / 2 +
        ' ml，可备小盒。两小盒 ¥' +
        smallMilkPrice +
        '，比批发大盒同量多花 ¥' +
        (smallMilkPrice - milkPrice / 2) +
        '。',
    )
}

// Reconcile each shift independently. A shortfall on Monday can't cancel
// excess on Tuesday. An unopened write-off never entered the serving line.
export function showMilkFlow(record, line) {
  const days = record.days ?? [record]
  let opened = 0, sent = 0, discarded = 0, pending = 0, unmatched = 0
  for (const day of days) {
    if (!day.milkFlow || day.milkFlow.partial || day.legacy) return
    const { opened: input = 0, sent: output = 0 } = day.milkFlow
    const { expired = 0, warm = 0 } = day.milkLoss ?? {}
    const loss = (day.wasteMilk || 0) - expired - warm
    const delta = input - output - loss - (day.openMilk || 0)
    if (day.openMilk != null && delta > 0) pending += delta
    else unmatched += Math.abs(delta)
    opened += input
    sent += output
    discarded += loss
  }
  if (!opened && !sent && !discarded) return
  line('鲜奶开盒 / 随杯交出', Math.round(opened) + ' / ' + Math.round(sent) + ' ml')
  if (discarded > 1e-6) line('其中开封后报废', volume(discarded))
  if (pending > 1e-6) line('已取未结（账推）', volume(pending))
  if (unmatched > 1e-6) line('鲜奶账差（逐日绝对值）', volume(unmatched))
}
