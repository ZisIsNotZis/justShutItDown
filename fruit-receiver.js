// A portion can still be in flight when a scoop, a tray exchange or a
// fresh batch changes the bin. Track the cut by its actual slot, never
// by an expiry time shared by several pieces and altered by cooling.
export function withdrawPortions(s, dates, start, count) {
  const p = s.prep
  const stroke = p?.stroke
  if (
    stroke?.slot >= 0 &&
    dates === (p.lastCatch ? p.catchDates : s.fruitDates)
  ) {
    if (stroke.slot >= start + count) stroke.slot -= count
    else if (stroke.slot >= start) stroke.slot = -1
  }
  return dates.splice(start, count)
}

export function addPortions(s, dates) {
  const p = s.prep,
    stroke = p.stroke
  if (!p.lastCatch && stroke?.slot >= 0) {
    const key = s.fruitDates[stroke.slot]
    // Stable sort leaves incoming ties behind the existing portion.
    for (const t of dates) if (t < key) stroke.slot++
  }
  s.fruitDates.push(...dates)
  s.fruitDates.sort((a, b) => a - b)
}

export function stillInBin(p, dates) {
  const stroke = p.stroke
  if (!stroke) return false
  if (stroke.slot == null)
    return dates.length > 0 && dates.at(-1) === stroke.until
  return stroke.slot >= 0 && stroke.slot < dates.length
}
