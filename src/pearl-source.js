import { pearlDeadline, scoopReason, trayHeld } from './drinks.js'
import { pickupRisk } from './pickup.js'
import { packed } from './unpack.js'

// Choose a whole dose before picking the cup up. A split dose is safe
// only when the ladle can stay with the same batch through both scoops.
export function selectPearls(s, c, n, staff = false, after = 0) {
  if (!n) return {}
  const { pot, tray } = s.kitchen
  const busy = scoopReason(s, staff)
  if (busy) return { problem: staff ? '分装勺在用，等你洗好！' : busy }
  const ready = (b) => b?.stage === 'ready' && b.left > 0
  const available = (b) =>
    ready(b) &&
    pearlDeadline(b) > s.time + 1 + after &&
    !pickupRisk(s, c, pearlDeadline(b))
  const batch = c.pearls ? c.pearlCatch?.end : null
  const matches = (b) => !staff || batch == null || batch === b.end
  const p = !packed(s, '珍珠锅') && ready(pot) && matches(pot)
  const t = !trayHeld(s) && ready(tray) && matches(tray)
  if (staff && batch != null && !p && !t)
    return { problem: '这杯已加过另一锅珍珠，先别混批！' }
  const fromPot = p && available(pot),
    fromTray = t && available(tray)
  if (!staff && batch != null) {
    if (fromTray && batch === tray.end) return { source: '珍珠盒' }
    if (fromPot && batch === pot.end) return { source: '珍珠锅' }
  }
  if (
    fromTray &&
    tray.left >= n &&
    (!fromPot ||
      pot.left < n ||
      tray.end < pot.end ||
      (!staff && tray.end === pot.end))
  )
    return { source: '珍珠盒' }
  if (fromPot && pot.left >= n) return { source: '珍珠锅' }
  // Players can finish the last serving and start a fresh pot. The
  // cup keeps the earlier expiry. Staff cannot leave a partial cup to cook.
  if (!staff && (fromPot || fromTray))
    return { source: fromTray ? '珍珠盒' : '珍珠锅' }
  if (fromPot && fromTray && pot.left + tray.left >= n) {
    if (pot.end !== tray.end) return { problem: '两锅别混，双份得用同一锅！' }
    return { source: '珍珠盒' }
  }
  if ((p && !fromPot) || (t && !fromTray))
    return { problem: '珍珠撑不到取件，先别加！' }
  return { problem: '锅和盒里的珍珠不够，帮我备料！' }
}

// Resolve before either seat acts. The destination may finish coating
// between aiming at the pot and the host applying a second seat's click.
export function potClick(s, id, h) {
  return id === '珍珠锅' && !s.hands[h] && s.kitchen.pot.stage === 'coating'
    ? '珍珠拌糖' : id
}

// A second click must not clean a new batch, undo a size change or
// scoop from a different pot after the other operator has acted.
export function pearlIntent(s, id) {
  const { pot, tray } = s.kitchen
  const batch = (b) => [b?.stage, b?.end, b?.left, b?.landing].join('/')
  if (id === '洗珍珠盒') return batch(tray)
  if (id === '清锅') return batch(pot)
  if (id === '珍珠盒') return batch(tray) + ':' + batch(pot)
  if (id === '珍珠份量' || (id === '珍珠锅' && pot.stage === 'empty'))
    return batch(pot) + ':' + Number(!!s.halfPot)
  // The last fold turns the same control into a scoop, and the last
  // portion turns it into a wash. Never reinterpret an in-flight click.
  if (id === '珍珠锅' || id === '珍珠拌糖') return batch(pot)
}
