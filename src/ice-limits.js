export const bankPrice = 42
export const capacity = 24
export const bankSize = 12
export const cycle = 30
export const storageLimit = (s) => capacity + (s.iceBank == null ? 0 : bankSize)
export const fillLimit = (s) => (s.iceBank ? storageLimit(s) : capacity)

// Assume checkout now: returned portions must leave before the night run.
export function overnightStock(s, enabled = s.iceBank) {
  const fresh = s.ice.reserve - (s.ice.reserveAges?.length ?? 0)
  return Math.max(fresh, capacity + (enabled ? bankSize : 0))
}

export function nightCharge(s, enabled = s.iceBank) {
  if (!enabled || s.ledger.iceNight) return 0
  const fresh = s.ice.reserve - (s.ice.reserveAges?.length ?? 0)
  return Math.max(0, overnightStock(s, enabled) - Math.max(capacity, fresh))
}
