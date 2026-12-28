// Daily odometers survive taking a reference sample. Only record devices
// installed at delivery, so a late purchase cannot create a zero baseline.
export function markSaleWalk(s) {
  if (!s.monitor) return
  const l = s.ledger
  l.walkStart = {
    at: s.time,
    bands: (s.bands ?? []).map((_, i) => l.walks?.[i]?.metres ?? 0),
    prep: l.prepMotion?.metres ?? 0,
    finish: l.motion?.metres ?? 0,
  }
}

export function afterSaleWalk(l) {
  const base = l.walkStart
  if (!base) return
  const rows = {}
  const add = (name, before, now) => {
    if (Number.isFinite(now) && now >= before)
      rows[name] = +(now - before).toFixed(1)
  }
  base.bands.forEach((v, i) => add((i + 1) + ' 号位', v, l.walks?.[i]?.metres ?? 0))
  add('小禾', base.prep, l.prepMotion?.metres)
  add('阿满', base.finish, l.motion?.metres)
  if (Object.keys(rows).length) return { at: base.at, rows }
}

export function showAfterSale(account, previous, add, line, live = false) {
  const current = live ? account.afterSale : afterSaleWalk(account)
  if (!current) return
  const then = previous?.day === account.day - 1 ? afterSaleWalk(previous) : null
  const seconds = Math.max(0, account.closed - current.at)
  const delta = (n, unit) => {
    const diff = +n.toFixed(1)
    return diff ? ' · 比昨天' + (diff > 0 ? '多' : '少') + Math.abs(diff) + unit : ' · 同昨天'
  }
  const change = then && !live ? delta(seconds - (previous.closed - then.at), '秒') : ''
  line(live ? '上次交杯至今' : '末杯交付到打烊', seconds.toFixed(1) + ' 秒' + change, 'dash')
  for (const [name, metres] of Object.entries(current.rows)) {
    const last = then?.rows[name]
    line(name + ' · 走动', metres.toFixed(1) + ' 米' +
      (!live && last != null ? delta(metres - last, '米') : ''))
  }
  add('small', live ? '含等客、备料和清洁。下一次交杯重新计。' : '含末杯后的等客、备料和清洁。仅比较连续两天都有记录的设备。')
}
