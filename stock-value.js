// Periodic weighted average, rounded once on closing stock. All residual
// cents stay in the expense, so even a multi-day mixed lot reconciles.
export function lot(start, cents, bought, paid, left, used) {
  const available = start + bought
  if (
    [start, cents, bought, paid, left].some(
      (n) => !Number.isSafeInteger(n) || n < 0,
    ) ||
    left > available ||
    (used != null && available - left !== used)
  )
    return
  const value = available ? Math.round(((cents + paid) * left) / available) : 0
  return {
    start,
    bought,
    left,
    used: available - left,
    paid,
    value,
    expense: cents + paid - value,
  }
}

// Positive change is cash tied up in new stock, negative change draws on
// purchases from earlier shifts. Receipts are ordered newest first.
export function stockChange(days) {
  if (!days.length) return
  let change = 0
  for (const [i, d] of days.entries()) {
    if (d.legacy || (i && d.day !== days[0].day - i)) return
    for (const entry of [d.ingredients, d.packaging]) {
      if (entry?.partial || !Number.isSafeInteger(entry?.change)) return
      change += entry.change
    }
  }
  return change
}
