import { nextLabel } from './labels.js'
import { recipe, heating, hotEnough, wings, heatDuration } from './drinks.js'
import { teaExpired } from './freshness.js'
import { handoffRow } from './staff.js'
import { trainedWing, warmPortion } from './staff-pearls.js'
import { blackStage } from './black-pot-state.js'
import { sweepTicket } from './sweep-ticket.js'
import { pickupRisk } from './pickup.js'
import { locked } from './press.js'

// Keep the centre available for a metered cold base while a side pad
// supplies heat. Defer ice and milk to their usual freshness checks.
export function coldAfterHeat(s, next) {
  if (
    !s.auto ||
    !s.wings ||
    s.clean.sensorSmear ||
    s.clean.hands.some(Boolean) ||
    s.jug?.running ||
    s.brew ||
    !next ||
    !['latte', 'jasmine'].includes(next.drink) ||
    !s.staff?.active ||
    !s.staff.bagging ||
    !s.staff.nearTap ||
    !sweepTicket(s, { label: next }) ||
    s.tea < recipe(next).tea ||
    teaExpired(s) ||
    pickupRisk(s, { label: next }, s.teaDate) ||
    s.teaDate <= s.time + 5 ||
    locked(s, 1)
  )
    return false
  const order = s.book.queue.find((o) => o.id === next.id)
  return (
    order?.pickupAt != null &&
    handoffRow(s, order)?.some(
      (i) => !s.slots[i] && !locked(s, i) && !s.shaker?.jobs[i],
    )
  )
}

// The right heater is reserved during the round trip. Only advance once
// the worker has chosen this specific cup, with enough pearls for both.
export function incomingScoop(s, c, next) {
  const w = s.staff
  if (
    !s.auto ||
    s.clean.hands.some(Boolean) ||
    !next ||
    c?.label?.id !== next.id ||
    c !== s.slots[2] ||
    w?.task !== '接杯' ||
    w.target !== 2 ||
    !sweepTicket(s, c) ||
    !trainedWing(s, c.label) ||
    w.warmPrep ||
    w.dirty.some(Boolean) ||
    locked(s, 2) ||
    s.shaker?.jobs[2] ||
    !sweepTicket(s, { label: next })
  )
    return false
  const plan = warmPortion(s, c)
  if (!plan?.source) return false
  if (!recipe(next).hot) return coldAfterHeat(s, next)
  if (
    recipe(next).black &&
    (!s.blackPot ||
      blackStage(s) !== '可接茶' ||
      s.blackPot.ml < recipe(next).tea ||
      s.blackPot.until <= s.time + heatDuration(next) + 1 ||
      pickupRisk(s, { label: next }, s.blackPot.until))
  )
    return false
  const batch = plan.source === '珍珠锅' ? s.kitchen.pot : s.kitchen.tray
  return (
    batch.left >=
    recipe(c.label).pearls - (c.pearls || 0) + (recipe(next).pearls || 0)
  )
}

export function spareWing(s, cup, relay) {
  if (!s.wings || !heating(cup, s.time) || hotEnough(cup, s.time)) return
  const next = nextLabel(s)
  if (
    !next ||
    next.id !== cup.label.id ||
    (!recipe(next)?.hot && !(relay && coldAfterHeat(s, next)))
  )
    return
  return wings.find(
    (i) =>
      !(i === 2 && s.staff?.warmPrep) &&
      !s.slots[i] &&
      !locked(s, i) &&
      !s.shaker?.jobs[i],
  )
}
