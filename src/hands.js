export function allHands(s) {
  return s.partner ? [...s.hands, ...s.partner.hands] : s.hands
}

export function toolOut(s, id) {
  return [s.hands, s.partner?.hands, s.staff?.hands, s.prepper?.hands].some(
    (hands) => hands?.some((x) => x?.tool === id && !x.catchTray),
  )
}

// A prepaid parcel stays checked out until it is mounted or returned.
// Staff can temporarily act through s.hands. Visit each pair only once.
export function carriedPackaging(s) {
  const held = { cups: 0, bags: 0, film: 0, opened: 0 }
  for (const hands of new Set([
    s.hands,
    s.partner?.hands,
    s.staff?.hands,
    s.prepper?.hands,
  ])) {
    for (const item of hands ?? []) {
      if (item?.tool === '整包杯') held.cups += item.count
      if (item?.tool === '袋摞' && item.paid) held.bags += item.count
      if (item?.tool === '卷膜') held.film += item.count
      if (item?.tool === '五连杯') held.opened += item.stocked || 0
    }
  }
  return held
}
