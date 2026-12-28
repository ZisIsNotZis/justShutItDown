export function waitDeadline(o) {
  const at = o.pickupAt ?? o.start
  return at + (o.due - at) * 0.75
}

// Reservations allow a partial pickup. The last cup still determines
// the wait review, even when the buyer has already taken the first bag.
export function collectionClock(o, now) {
  const left = waitDeadline(o) - now
  const due = Math.max(0, Math.ceil(o.due - now))
  const service =
    left < 0
      ? '已久等 ' + Math.ceil(-left) + ' 秒'
      : '距久等 ' + Math.floor(left) + ' 秒'
  return service + ' · 距撤单 ' + due + ' 秒'
}
