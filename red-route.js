// Keep customer numbers stable. Only the future print sequence changes.
export function redIndices(items) {
  return items
    .map((_, i) => i)
    .sort(
      (a, b) =>
        Number(items[a].drink === 'blackPearl') -
        Number(items[b].drink === 'blackPearl'),
    )
}
export function redBooking(p) {
  if (p.copies !== 1 || !p.party?.length) return false
  const drinks = new Set(p.party.map((line) => line.drink))
  return (
    drinks.size === 2 && drinks.has('blackMilk') && drinks.has('blackPearl')
  )
}

// The booking itself is authoritative, including older single-scoop bookings.
export function redSummary(lines) {
  const last = lines[8]
  return last?.extraPearls
    ? '四杯红茶鲜奶、四杯单珠，半糖去冰。9号双珠' +
        (last.sugar === 0 ? '不另加糖' : last.sugar === 1 ? '半糖' : '全糖') +
        (last.ice ? '加冰' : '去冰')
    : '四杯红茶鲜奶、五杯加珠，半糖去冰'
}
