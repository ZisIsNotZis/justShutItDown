import { teaExpired } from './freshness.js'

// These are disposal routes. Tea passing the nozzle onto the floor is
// already in spilled, and transfers between tanks are not losses.
const reasons = {
  bitter: '泡苦报废',
  drained: '手动排茶',
  staffDrain: '小禾排茶',
  replaced: '换批撤茶',
  closing: '收工余茶',
  jug: '洗壶余茶',
  cup: '杯中倒茶',
  blender: '清缸余茶',
  unknown: '未分项弃茶',
}

export function loseTea(ledger, route, ml, expired = false) {
  if (!(ml > 0)) return
  ledger.wasteTea = (ledger.wasteTea || 0) + ml
  const loss = (ledger.teaLoss ??= {})
  loss[route] = (loss[route] || 0) + ml
  if (expired) {
    const key = route + 'Expired'
    loss[key] = (loss[key] || 0) + ml
  }
}

export function discardTank(shop, tank, route, ml = tank.tea) {
  loseTea(shop.ledger, route, ml, teaExpired(tank, shop.time))
}

// Recover only documented routes on old receipts. closingTea was rounded.
// Calculate the remainder per day, before combining different save eras.
export function teaBreakdown(d) {
  const loss = { ...d.teaLoss }
  if (d.drained) loss.drained = d.drained
  const known = Object.keys(reasons).reduce((n, k) => n + (loss[k] || 0), 0)
  let rest = d.wasteTea - known
  if (!loss.closing && d.closingTea && rest > 0) {
    loss.closing = Math.min(rest, d.closingTea)
    rest -= loss.closing
  }
  if (rest > 1e-6) loss.unknown = (loss.unknown || 0) + rest
  return loss
}

function amount(ml) {
  return ml < 0.5 ? '不足 1 ml' : Math.round(ml) + ' ml'
}

export function showTeaLoss(d, line) {
  if (!d.wasteTea) return
  const loss = teaBreakdown(d)
  for (const [key, name] of Object.entries(reasons)) {
    if (!loss[key]) continue
    const expired = loss[key + 'Expired']
    line(
      '　' + name,
      amount(loss[key]) + (expired ? ' · 其中过期 ' + amount(expired) : ''),
    )
  }
}
