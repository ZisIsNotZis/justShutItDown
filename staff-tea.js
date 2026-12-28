import { brewSize } from './tea-portions.js'
import { openingLitres } from './opening-tea.js'
import { cartonMl } from './milk-lots.js'
import { scoopsPerBag } from './pearl-stock.js'
import { readyReserve } from './reserve.js'
import { bitter } from './brew.js'
import { ticketGap } from './ticket-gap.js'
import { serviceTimes } from './lot-plan.js'
import { teaLitres, teaRackSpace, teaBoxSize } from './tea-stock.js'
import { allHands } from './hands.js'
import { teaExpired, flagged, teaWindow } from './freshness.js'
import { recipe, volume } from './drinks.js'

// Deduct labelled work per ticket, then shared supply once across the queue.
function teaGap(s) {
  const o = s.book.queue[0]
  if (!o || teaExpired(s)) return 0
  const hands = allHands(s)
  if (hands.some((c) => c?.tool === '茶包')) return 0
  const orders = s.prepPage && s.prepper?.teaQueue ? s.book.queue : [o]
  const when = serviceTimes(s)
  const near = orders.filter((ticket) => when(ticket) < s.time + teaWindow)
  if (!near.length) return 0
  let tolerance = Infinity
  for (const ticket of near)
    for (const line of ticket.items ?? [ticket])
      if (!line.done) tolerance = Math.min(tolerance, recipe(line).tolerance)
  const ml = openTeaGap(s, near)
  if (ml <= tolerance) return 0
  // Subtract fractional tea in the tap and receiving cup before rounding to bags.
  return brewSize(s, ml)
}
export function openTeaGap(s, orders) {
  const hands = allHands(s)
  let brewing =
    (s.brew || s.steepedAt != null ? (s.batch ?? 3000) : 0) +
    (s.loader?.packet?.litres ?? 0) * 1000
  const lots = [{ amount: s.tea, until: s.teaDate ?? Infinity }]
  const v = s.reserve
  if (v) {
    if (v.brew || (v.steepedAt != null && !bitter(v, s.time)))
      brewing += v.batch ?? 3000
    else if (v.flow || readyReserve(s))
      lots.push({ amount: v.tea, until: v.teaDate })
  }
  for (const c of [...hands, ...s.slots, s.jug?.dock]) {
    if (!c?.tea || c.black || c.label || c.lid || flagged(s, c)) continue
    if (c.tool === '分茶壶' || (!c.tool && volume(c) === c.tea))
      lots.push({ amount: c.tea, until: c.until ?? Infinity })
  }
  return ticketGap(s, orders, 'tea', brewing, lots)
}
export function teaAlert(s, w) {
  if (teaExpired(s) && (s.open || s.jug?.running))
    return '主桶过期了，先关出茶阀！'
  if (teaExpired(s) && w.teaDuty && s.book.queue.length)
    return readyReserve(s) ? '主桶过期，我去下放备茶！' : '主桶过期，我来排茶！'
  if (teaExpired(s))
    return readyReserve(s)
      ? '主桶过期了，点备茶下放换掉！'
      : '主桶过期了，排掉才能投茶！'
  if (w.teaReserve && s.autoFeed && teaExpired(s.reserve, s.time))
    return '高位备茶过期了，有缺口我再换！'
  if (s.loader?.packet) {
    if (!s.boiler.on) return '仓里有茶包，烧水机还没开！'
    if (s.boiler.hold && s.boiler.litres < s.loader.packet.litres)
      return '仓里有茶包，补水停了！'
    return ''
  }
  if (
    w.teaReserve &&
    s.autoFeed &&
    s.reserve?.tea &&
    !s.reserve.flow &&
    !readyReserve(s)
  )
    return '备茶临期，来不及下放！'
  const n = batchLitres(s)
  if (!n) return ''
  if (!s.boiler.on) return '烧水机还没开！'
  if (s.boiler.hold && s.boiler.litres < n)
    return '热水还差' + (n - s.boiler.litres) + '升，补水停了！'
  if (!teaLitres(s.leaves) && w.teaSupply) {
    if (s.leaves.eta > 0) return '茶盒还有' + Math.ceil(s.leaves.eta) + '秒到！'
    return ''
  }
  if (!teaLitres(s.leaves) && w.hands[0]?.tool !== '茶包')
    return '茶架空了，帮我补茶包！'
  return ''
}
// Prefer a parallel infusion while the bottom tank serves. Keep the
// hopper available for a cold start or when the upper tank is occupied.
function slowBatch(s) {
  // Milk and pearl rounds can outlast a full upper tank's freshness window.
  const o = s.book.queue[0]
  if (!o || o.left < 6) return false
  let milk = 0,
    pearls = 0
  for (const line of o.items ?? [o]) {
    if (line.done) continue
    const r = recipe(line)
    const copies = o.items ? 1 : o.left
    milk += (r.milk || 0) * copies
    pearls += (r.pearls || 0) * copies
    if (milk >= cartonMl || pearls >= 2 * scoopsPerBag) return true
  }
  return false
}
function batchLitres(s) {
  return Math.min(slowBatch(s) ? 2 : 3, teaGap(s))
}
function destination(s, w) {
  if (!w.active || !s.boiler.on) return
  const v = s.reserve
  const main = w.teaDuty && s.loader && !s.loader.packet
  if (
    w.teaReserve &&
    s.autoFeed &&
    v?.autoLift &&
    (!slowBatch(s) || s.tea <= 900) &&
    (!v.tea || teaExpired(v, s.time)) &&
    !v.flow &&
    !v.brew &&
    v.steepedAt == null &&
    !v.leaves.spent &&
    !v.leaves.rinse &&
    (!main || s.tea || s.brew)
  )
    return '备茶桶'
  if (main) return '预投茶包'
  // Manual refills wait for a truly empty main tank. Never pour away
  // a partial batch or compete with the reserve transfer or hopper.
  if (
    w.handBrew &&
    w.teaDuty &&
    !s.loader &&
    s.phase === 'service' &&
    !s.tea &&
    !s.brew &&
    s.steepedAt == null &&
    !s.leaves.spent &&
    !s.leaves.rinse &&
    !s.jug?.running &&
    !s.open &&
    !v?.flow &&
    !readyReserve(s)
  )
    return '泡茶'
}
function nextPacket(s, target) {
  if (!target) return 0
  const n = batchLitres(s)
  if (s.boiler.hold && s.boiler.litres < n) return 0
  return n
}

export function teaJob(s, w) {
  const c = w.hands[0]
  if (
    w.active &&
    w.liftRefill &&
    !w.hands.some(Boolean) &&
    !w.dirty.some(Boolean)
  )
    return [s.brew ? '等续泡' : '续桶提篮', '泡茶', 0]
  const enabled = w.active && w.teaDuty
  const supply = w.active && w.teaSupply
  if (c?.tool === '茶盒')
    return supply && teaRackSpace(s) > 0
      ? ['茶盒补架', '茶包', 0]
      : ['退茶盒', '收茶', 0]
  if (c?.tool === '湿茶包') return ['送茶渣', '厨余桶', 0]
  const target = destination(s, w)
  if (c?.tool === '茶包') {
    const want = nextPacket(s, target)
    if (!want || c.litres > want) return ['退干茶', '茶包', 0]
    if (c.litres < want && teaLitres(s.leaves)) return ['添小袋', '小茶包', 0]
    if (target === '备茶桶') return ['泡备茶', target, 0]
    if (target === '泡茶')
      return [s.boiler.litres < c.litres ? '续泡等水' : '手动续泡', target, 0]
    return ['装预投仓', '预投茶包', 0]
  }
  const upper = w.active && w.teaReserve
  if (
    (!enabled && !supply && !upper) ||
    w.hands.some(Boolean) ||
    w.dirty.some(Boolean)
  )
    return
  // The spring drain is held for one simulation step at a time. Recheck
  // both outlets, the ticket and the actual batch before each contact.
  if (
    enabled &&
    s.book.queue.length &&
    teaExpired(s) &&
    !s.open &&
    !s.jug?.running &&
    !s.reserve?.flow &&
    !s.brew &&
    s.steepedAt == null
  )
    return readyReserve(s)
      ? ['换过期茶', '备茶下放', 0]
      : ['排过期茶', '排茶', 0]
  if (enabled || upper) {
    if (enabled && s.leaves.spent) return ['取主桶茶渣', '取茶渣', 0]
    if (s.reserve?.leaves.spent) return ['取备桶茶渣', '备桶取渣', 0]
  }
  const stock = teaLitres(s.leaves)
  const want = nextPacket(s, target)
  if (supply) {
    const b = s.leaves,
      space = teaRackSpace(s)
    if (
      b.eta === 0 &&
      space > 0 &&
      (stock <= 3 || space >= (b.dockBags ?? teaBoxSize * 3))
    )
      return ['搬茶盒', '收茶', 0]
    if (
      b.eta === null &&
      !allHands(s).some((c) => c?.tool === '茶盒') &&
      (w.startTea ? openingLitres(s) : teaGap(s)) > stock
    )
      return ['叫茶盒', '订茶', 0]
  }
  if (want && stock) return ['取干茶', want === 3 ? '茶包' : '小茶包', 0]
}

export const teaStops = {
  洗红壶: [-2.179, 1.18, 2.81],
  红茶包: [-2.055, 1.65, 2.88],
  泡红茶: [-2.055, 1.49, 2.83],
  泡茶: [0, 1.58, 0.27],
  珍珠锅: [1.62, 1.31, 2.92],
  珍珠拌糖: [1.62, 1.38, 3.04],
  清锅: [1.62, 0.616, 2.83],
  珍珠份量: [1.62, 0.792, 2.79],
  订干珠: [2.25, 0.442, 2.78],
  干珠架: [2.25, 0.26, 2.7],
  收干珠: [-2.055, 1.02, 3.04],
  排茶: [-0.219, 1.313, 0.1],
  备茶下放: [0.68, 1.851, 0.079],
  备茶桶: [0.68, 2.075, 0.076],
  收茶: [-1.52, 0.956, 3.114],
  订茶: [0.625, 1.24, 0.052],
  取茶渣: [0, 1.99, 0.02],
  备桶取渣: [0.68, 2.325, 0.053],
  茶包: [0.625, 1.43, 0.052],
  小茶包: [0.625, 1.078, 0.052],
  预投茶包: [-0.49, 2.155, 0.06],
}
