import { caseBalance } from './case-budget.js'
import { ticketGap } from './ticket-gap.js'
import { pearlDeadline } from './drinks.js'
import { allHands } from './hands.js'
import { boxPrice, shelfLimit, scoopsPerBag, dryMoving } from './pearl-stock.js'

// Count each unserved ticket once. A filled cup in a hand or bag is
// already supplied. A replacement ticket for a spoiled cup still needs pearls.
export function dryGap(s) {
  return pearlGap(s, s.dry.count * scoopsPerBag)
}

export function pearlGap(
  s,
  covered = 0,
  queue = s.book.queue,
  reserveUntil = 0,
) {
  if (!s.book.queue.length) return 0
  const orders = queue.filter((o) => o.left && o.due > s.time)
  const { pot, tray } = s.kitchen
  const lots = []
  if (
    ['ready', 'boiling', 'rest', 'drain', 'straining', 'coating'].includes(
      pot.stage,
    )
  )
    lots.push({ amount: pot.left, until: pearlDeadline(pot) })
  if (tray?.stage === 'ready')
    lots.push({
      amount: tray.left + Number(!!tray.landing),
      until: pearlDeadline(tray),
    })
  for (const spoon of allHands(s))
    if (spoon?.tool === '珍珠勺' && s.time < pearlDeadline(spoon))
      lots.push({
        amount: spoon.count || Number(!!spoon.drop?.air),
        until: pearlDeadline(spoon),
      })
  return ticketGap(
    s,
    orders,
    'pearls',
    covered,
    reserveUntil ? lots.filter((l) => l.until > reserveUntil) : lots,
  )
}

export function dryJob(s, w) {
  const b = s.dry
  const duty = w.active && w.dryDuty
  if (w.hands[0]?.tool === '干珠盒')
    return duty && !w.dirty[0] && b.count < shelfLimit
      ? ['干珠上架', '干珠架', 0]
      : ['退干珠盒', '收干珠', 0]
  if (
    !duty ||
    w.hands.some(Boolean) ||
    w.dirty.some(Boolean) ||
    dryMoving(s) ||
    b.eta > 0
  )
    return
  if (b.eta === 0) {
    if (b.count + b.dock <= shelfLimit) return ['搬干珠盒', '收干珠', 0]
    return
  }
  if (!dryGap(s)) return
  if (caseBalance(s) < boxPrice * 100) {
    w.caseHeld = '干珠'
    return
  }
  return ['订干珠盒', '订干珠', 0]
}
