// Both bookings have five contiguous groups of twenty and the same
// pickup window. Only the festival itself qualifies for the dual event.
export function schoolParty(order) {
  return order?.event === '校庆' || order?.event === '撤场班组'
}
