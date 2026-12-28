import { mixReceiver } from './mix-receiver.js'
import { sweepTicket } from './sweep-ticket.js'
import { catchError, pearlDeadline, recipe, canTopUp } from './drinks.js'
import { locked } from './press.js'

export function pearlNeed(s, c) {
  const l = c?.label,
    r = recipe(l)
  if (!l || l.void || !r?.pearls) return 0
  // Keep pearls out of raw fruit. During blending, only the actual
  // receiver can take them, with room for the entire contents of the jar.
  if (r.blended && !c.blended) {
    if (mixReceiver(s) !== c) return 0
  } else if (!canTopUp(c, l)) return 0
  return Math.max(0, r.pearls - (c.pearls || 0))
}

// Local gesture only. Inventory moves exclusively through the normal scoop
// action. A network snapshot can replace cup objects without moving a cup.
export function pearlPass(s, h, gesture, hits, reachable, settling = false) {
  const spoon = s.hands[1 - h]
  const tray = s.kitchen.tray
  const pending = gesture.pending
  const available =
    (tray?.stage === 'ready' ? tray.left : 0) +
    (spoon?.drop ? 0 : spoon?.count || 0)
  if (
    !available ||
    !tray ||
    s.time >= pearlDeadline(tray) ||
    spoon?.end !== tray.end ||
    spoon?.tool !== '珍珠勺' ||
    s.hands[h]?.tool !== '端珠盒' ||
    s.clean.hands.some(Boolean)
  ) {
    pending.clear()
    return
  }
  const identity = (i) => s.revisions?.[i] ?? s.slots[i]
  const missing = (c) => (gesture.byLabel ? pearlNeed(s, c) : c?.pearls ? 0 : 1)
  const open = (i) =>
    missing(s.slots[i]) > 0 &&
    !catchError(s, s.slots[i]) &&
    !locked(s, i) &&
    !s.shaker?.jobs[i] &&
    reachable(i)
  const ticket = (i) => (gesture.byLabel ? sweepTicket(s, s.slots[i]) : null)
  for (const [i, queued] of pending)
    if (identity(i) !== queued.cup || ticket(i) !== queued.ticket || !open(i))
      pending.delete(i)
  for (const i of hits) {
    if (pending.size >= available) break
    if (gesture.seen.has(i) || !open(i)) continue
    const key = ticket(i)
    if (gesture.byLabel && !key) continue
    pending.set(i, { cup: identity(i), ticket: key })
    gesture.seen.add(i)
  }
  if (settling || spoon.drop || gesture.wait > 0 || !pending.size) return
  const i = pending.keys().next().value
  if (gesture.second === i && !s.slots[i].pearls) {
    pending.delete(i)
    return
  }
  // Only follow up if the first scoop actually landed in this cup.
  // A miss or a blocked attempt must not drain the box on repeated frames.
  if (available < 2 || missing(s.slots[i]) < 2 || gesture.second === i)
    pending.delete(i)
  else gesture.second = i
  return i
}
