import { loseMilk, emptyOpenMilk } from './milk-loss.js'
import {
  cartonWarning,
  cartonMl,
  milkPrice,
  smallMilkPrice,
  nextMilkHand,
  rotateMilk,
  milkSlots,
  nextCarton,
  openedLife,
  milkEntry,
  exposureLeft,
  exposureLimit,
} from './milk-lots.js'
import { earliestPickup } from './pickup.js'
import { ticketGap } from './ticket-gap.js'
import { caseBalance } from './case-budget.js'
import { post, receiveCost } from './day.js'
import { allHands } from './hands.js'

export { cartonMl, milkPrice, smallMilkPrice }
export const milkOpeningCost = 600
export const milkCredit = 14
export const shelfSize = 3,
  milkLead = 24
export function cartonVolume(pack) {
  return pack?.small ? cartonMl / 2 : cartonMl
}
// Days are inclusive gameplay dates. The cold locker holds one delivery.
export function milkStock(day) {
  return {
    shelf: Array.from({ length: shelfSize }, () => ({
      through: day + 2,
      consigned: true,
    })),
    dock: [],
    eta: null,
  }
}
// Gameplay seconds outside refrigeration. Rechilling pauses the clock.
export { exposureLimit, exposureLeft }
export function cartonHint(pack) {
  const left = exposureLeft(pack)
  return left
    ? (pack.small ? '小盒 390 ml' : '奶盒') +
        ' · 离柜还可 ' +
        Math.ceil(left) +
        ' 秒'
    : '离柜超时 · 去左端倒掉'
}
function carryingMilk(s) {
  return receivingMilk(s) || allHands(s).some((c) => c?.tool === '奶盒')
}
export function advanceMilk(s, dt) {
  if (Number.isFinite(dt)) {
    for (const c of [...allHands(s), ...(s.prepper?.hands ?? [])]) {
      if (c?.tool !== '奶盒') continue
      const total = (c.exposed ?? 0) + dt
      c.exposed = total >= exposureLimit - 1e-8 ? exposureLimit : total
    }
  }
  const m = s.dairy
  if (m.eta === null) return
  m.eta -= dt
  if (m.eta > 1e-9) return
  m.eta = null
  m.dock = Array.from({ length: 2 }, () => ({
    through: s.day + 2,
    ...(m.small ? { small: true } : {}),
  }))
  delete m.small
}
export function canBorrow(s) {
  const { shelf, dock, eta } = s.dairy
  return (
    s.money < milkPrice &&
    !shelf.length &&
    !dock.length &&
    eta === null &&
    !carryingMilk(s) &&
    (!s.kitchen.milk || s.time >= s.kitchen.milkUntil)
  )
}
export function cartonChoice(s, id, h) {
  const shelf = s.dairy.shelf
  const carton = shelf[milkSlots.indexOf(id)]
  if (!carton) return '这格空了'
  if (shelf[0].through < s.day)
    return carton.through < s.day
      ? '过期奶 · 空手撤掉过期盒'
      : '先空手点蓝牌撤掉过期奶'
  if (carton.through !== shelf[0].through)
    return '先用第' + shelf[0].through + '天到期的奶'
  const info =
    cartonVolume(carton) +
    ' ml · ' +
    (carton.consigned ? '寄售 ¥6' : '已付') +
    ' · 开盒余期 ' +
    Math.ceil(openedLife(carton)) +
    ' 秒'
  if (h == null)
    return (
      info + (carton.clip ? ' · 点盒撤夹，恢复轮转' : ' · 空手点盒，夹为下一盒')
    )
  if (s.hands[h]) return '空手点盒指定下一盒'
  const remove = carton.clip
  for (const c of shelf) delete c.clip
  if (remove) return '已撤夹 · 同日期先用离柜久的'
  carton.clip = true
  return '下次开奶 · ' + info
}
export function milkHint(s, id) {
  const { shelf, dock, eta } = s.dairy
  const next = nextCarton(shelf)
  if (id === '订小奶' && eta === null && !dock.length && !carryingMilk(s))
    return '订小奶 · 两盒 ¥6 · 每盒 390 ml 做三杯，同占一格'
  if (canBorrow(s)) return '空手点奶架赊两盒 ¥' + milkCredit + ' · 24 秒送达'
  if (id === '奶架' || id === '收奶') {
    const h = nextMilkHand(s.hands)
    if (h >= 0) {
      const left = exposureLeft(s.hands[h])
      if (!left) return '离柜超时 · 到左端倒掉，再洗手'
      const where =
        id === '收奶'
          ? '退回收奶柜'
          : shelf.length >= shelfSize
            ? '奶架满了，退回收奶柜'
            : '点奶架入柜'
      return (h ? '右手' : '左手') + '这盒 · ' + where
    }
  }
  if (id === '奶架')
    return (
      '冷藏 ' +
      shelf.length +
      '/' +
      shelfSize +
      (shelf.length
        ? (next.small ? ' · 下盒390 ml · 最早到第 ' : ' · 最早到第 ') +
          next.through +
          ' 天' +
          (next.through < s.day
            ? ' · 空手撤货'
            : next.consigned
              ? ' · 先开蓝盖寄售 ¥6'
              : ' · 先开绿盖已付') +
          (next.through < s.day
            ? ''
            : next.clip
              ? ' · 黄夹优先'
              : shelf[1]?.through === next.through
                ? ' · 同日点盒选下盒'
                : '')
        : ' · 持奶盒入柜')
    )
  if (id !== '收奶' && id !== '订奶' && id !== '订小奶') return
  if (eta !== null)
    return (
      (s.dairy.small ? '小盒奶配送 · ' : '冷藏配送 · ') +
      Math.ceil(eta) +
      ' 秒后送达'
    )
  if (dock.length)
    return (
      '收茶台下有 ' +
      dock.length +
      (dock[0].small ? ' 小盒 · 至第 ' : ' 盒 · 至第 ') +
      dock[0].through +
      ' 天' +
      (dock[0].through < s.day ? ' · 空手撤货' : '')
    )
  if (carryingMilk(s)) {
    const held = s.hands.filter((c) => c?.tool === '奶盒')
    if (!held.length) return receivingMilk(s) ? '小禾正在收奶' : '搭档正在收奶'
    if (!held.some(exposureLeft)) return '超时奶不能退回'
    return id === '收奶' ? '可退回未超时奶盒' : '持奶盒点奶架入柜'
  }
  return '奶柜下订奶 · 两盒 ¥' + milkPrice + ' · 24 秒送达'
}
function clearExpired(s, stock) {
  const expired = stock.filter((c) => c.through < s.day)
  if (!expired.length) return
  const paid = expired.filter((c) => !c.consigned).length
  loseMilk(
    s.ledger,
    'expired',
    expired.reduce((n, c) => n + (c.consigned ? 0 : cartonVolume(c)), 0),
  )
  milkEntry(s, 'returned', expired.length - paid)
  milkEntry(s, 'expired', paid)
  stock.splice(0, expired.length)
  return (
    '撤下到期奶 ' +
    expired.length +
    ' 盒 · 已付报废 ' +
    paid +
    ' 盒 · 寄售退回 ' +
    (expired.length - paid) +
    ' 盒'
  )
}
export function milkAction(s, id, h) {
  const m = s.dairy,
    c = s.hands[h]
  if (c?.tool === '奶盒') {
    if (!exposureLeft(c)) {
      if (id !== '倒掉') return cartonHint(c)
      loseMilk(s.ledger, 'warm', cartonVolume(c))
      s.hands[h] = null
      s.clean.hands[h] = true
      milkEntry(s, 'warm')
      return '离柜超时报废 ' + cartonVolume(c) + ' ml · 去洗手'
    }
    if (id !== '奶架' && id !== '鲜奶' && id !== '收奶')
      return '拿奶盒点奶架入柜，或放回收奶柜'
    const shelf = id === '收奶' ? m.dock : m.shelf
    if (shelf.length >= (id === '收奶' ? 2 : shelfSize))
      return '冷柜满了 · 可放回收奶柜'
    shelf.push({
      ...(c.small ? { small: true } : {}),
      through: c.through,
      exposed: c.exposed ?? 0,
    })
    rotateMilk(shelf)
    s.hands[h] = null
    return id === '收奶' ? '退回收奶柜' : '鲜奶入柜 · 先开临期盒'
  }
  if (c) return '腾出一只手'
  if (id === '订奶' || id === '订小奶') {
    if (m.eta !== null || m.dock.length || carryingMilk(s))
      return milkHint(s, id)
    const small = id === '订小奶'
    if (!small && canBorrow(s)) return milkHint(s, id)
    const price = small ? smallMilkPrice : milkPrice
    if (s.money < price) return '订两盒还差 ¥' + (price - s.money).toFixed(2)
    receiveCost(s, small ? 'small' : 'milk', 2, '鲜奶进货', price * 100)
    if (small) {
      m.small = true
      milkEntry(s, 'smallOrders')
    }
    m.eta = milkLead
    return milkHint(s, id)
  }
  if (id === '奶架' && canBorrow(s)) {
    receiveCost(s, 'milk', 2, '鲜奶赊购', milkCredit * 100)
    m.eta = milkLead
    return '赊购两盒 · 已记账 ¥' + milkCredit + ' · 24 秒送达'
  }
  if (id === '奶架') return clearExpired(s, m.shelf) ?? milkHint(s, id)
  const removed = clearExpired(s, m.dock)
  if (removed) return removed
  if (!m.dock.length) return milkHint(s, id)
  const carton = m.dock.shift()
  s.hands[h] = { tool: '奶盒', count: 1, ...carton }
  return (
    (carton.small ? '小盒鲜奶 · 可用至第 ' : '鲜奶 · 可用至第 ') +
    carton.through +
    ' 天 · 点奶架'
  )
}
export function openMilk(s) {
  const k = s.kitchen,
    m = s.dairy
  if (k.milk && s.time < k.milkUntil) return '还有 ' + k.milk + ' ml 奶'
  if (!m.shelf.length) return milkHint(s, '订奶')
  if (m.shelf[0].through < s.day) return '到期奶不能开 · 空手点下层奶架撤货'
  const carton = nextCarton(m.shelf)
  m.shelf.splice(m.shelf.indexOf(carton), 1)
  if (carton.clip) milkEntry(s, 'chosen')
  emptyOpenMilk(s, 'replaced')
  milkEntry(s, carton.consigned ? 'consigned' : 'paid')
  if (carton.consigned) post(s, '鲜奶', -milkOpeningCost)
  k.milkBatch = (k.milkBatch ?? 0) + 1
  k.milkExposed = carton.exposed ?? 0
  k.milk = cartonVolume(carton)
  k.openedMl = k.milk
  const flow = (s.ledger.milkFlow ??= { partial: true })
  flow.opened = (flow.opened || 0) + k.milk
  if (carton.small) milkEntry(s, 'smallOpened')
  k.milkUntil = s.time + openedLife(carton)
  return (
    (carton.small
      ? '开一小盒鲜奶，够做三杯 · 柜里剩 '
      : '开一盒鲜奶，够做六杯 · 柜里剩 ') +
    m.shelf.length +
    ' 盒 · 本盒余期 ' +
    Math.ceil(k.milkUntil - s.time) +
    ' 秒'
  )
}

// Don't encourage a write-off while another accepted cup can use this
// batch. Direct reservations can skip the check. A jug already drawn is
// separate stock and retains its own deadline across the change.
function earlierMilkOrder(s) {
  return s.book.queue.find((o) => {
    if (!o.left) return false
    const at = earliestPickup(s, o)
    return (
      at < s.kitchen.milkUntil && at < o.due && ticketGap(s, [o], 'milk', 0)
    )
  })
}
export function milkWaitHint(s) {
  const early = earlierMilkOrder(s)
  if (early)
    return (
      '余奶可先做 #' + early.id + (early.pickupAt != null ? ' · 当面递' : '')
    )
  if (!s.dairy.shelf.length) return '柜里没下一盒，先补奶'
  if (s.dairy.shelf[0].through < s.day) return '先撤奶架上的过期盒'
  const wait = Math.ceil(s.kitchen.milkUntil - s.time - cartonWarning)
  return '先做别单，最迟 ' + wait + ' 秒后可撤奶'
}
export function canDrainMilk(s) {
  const { milk, milkUntil } = s.kitchen
  if (!milk) return false
  if (milkUntil <= s.time + cartonWarning) return true
  if (
    !s.book.queue.some(
      (o) =>
        (o.riderAt ?? o.pickupAt) != null && earliestPickup(s, o) >= milkUntil,
    )
  )
    return false
  const shelf = s.dairy.shelf
  if (!shelf.length || shelf[0].through < s.day) return false
  // After draining, the operator can clip a fresher carton of the same date.
  const nextUntil =
    s.time +
    Math.max(
      ...shelf
        .filter((pack) => pack.through === shelf[0].through)
        .map(openedLife),
    )
  if (nextUntil <= milkUntil) return false
  const later = []
  for (const o of s.book.queue) {
    if (!o.left) continue
    const at = earliestPickup(s, o)
    if (at >= o.due) continue
    if (at >= milkUntil && at < nextUntil) later.push(o)
  }
  if (!later.length || earlierMilkOrder(s)) return false
  const jugs = allHands(s)
    .filter((c) => c?.tool === '定量奶壶')
    .map((c) => ({ amount: 130 * c.count, until: c.until }))
  return ticketGap(s, later, 'milk', 0, jugs) > 0
}
export function drainMilk(s, h) {
  const k = s.kitchen
  if (s.hands[h]) return '空手按撤奶'
  if (s.clean.hands[h]) return '先洗手'
  if (!k.milk) return '柜里没有开封奶'
  if (s.outlets?.milk > s.time) return '等鲜奶出口收手'
  if (!canDrainMilk(s))
    return '仅剩 15 秒内可撤奶，或余奶无单可用且换盒能赶上取件'
  const ml = k.milk
  emptyOpenMilk(s, 'drained')
  milkEntry(s, 'drainedMl', ml)
  k.milk = 0
  k.milkUntil = 0
  return '撤掉余奶 ' + ml + ' ml · 空手点鲜奶开下一盒'
}

// Re-evaluate the two real cabinets after every move. No reserved cartons.
export function receivingMilk(s) {
  return !!s.prepper?.hands.some((c) => c?.tool === '奶盒')
}
// One delivery occupies the entire receiving locker. Re-evaluate from the
// live tickets after unloading, including cups made during the trip.
export function milkPurchase(s) {
  const { dock, eta } = s.dairy
  if (eta !== null || dock.length || carryingMilk(s) || !s.book.queue.length)
    return
  const gap = milkGap(s, s.book.queue)
  if (!gap) return
  const budget = caseBalance(s)
  if (budget < smallMilkPrice * 100) return '缺款'
  return gap <= cartonMl || budget < milkPrice * 100 ? '订小奶' : '订奶'
}

// A carton in the receiving locker still needs a free hand and a shelf slot.
function milkGap(s, queue) {
  const orders = queue.filter((o) => o.left && o.due > s.time + milkLead)
  if (!orders.length) return 0
  const { shelf } = s.dairy
  let covered = 0
  for (const c of shelf)
    if (c.through >= s.day && exposureLeft(c) > 0) covered += cartonVolume(c)
  return openMilkGap(s, orders, covered)
}
export function openMilkGap(s, orders, covered = 0) {
  const k = s.kitchen
  const lots = [{ amount: k.milk, until: k.milkUntil }]
  for (const c of allHands(s))
    if (c?.tool === '定量奶壶')
      lots.push({ amount: 130 * c.count, until: c.until })
  return ticketGap(s, orders, 'milk', covered, lots)
}
export function receiveAhead(s, queue) {
  const { dock, shelf } = s.dairy
  if (!dock.length || carryingMilk(s) || !milkGap(s, queue)) return
  if (dock.some((c) => c.through < s.day))
    return ['收奶', '左键撤下收奶柜过期盒']
  if (shelf.length < shelfSize)
    return ['收奶', '左键先收奶，腾出配送柜 · J 暂缓']
  if (shelf.some((c) => c.through < s.day))
    return ['奶架', '左键撤到期奶，腾位收货 · J 暂缓']
}
export function milkRun(s, w) {
  const { shelf, dock } = s.dairy
  const carrying = nextMilkHand(w.hands)
  const expired = (c) => c.through < s.day
  const available = shelfSize - shelf.length
  if (carrying >= 0) {
    const left = exposureLeft(w.hands[carrying])
    if (!left) return ['弃热奶', '倒掉', carrying]
    if (
      w.active &&
      w.milkDuty &&
      w.target === '收奶' &&
      left > cartonWarning &&
      carrying === 0 &&
      !w.hands[1] &&
      !w.dirty[1] &&
      available >= 2 &&
      dock.length &&
      !dock.some(expired)
    )
      return ['搬鲜奶', '收奶', 1]
    return available > 0
      ? ['奶盒入柜', '奶架', carrying]
      : ['退奶盒', '收奶', carrying]
  }
  if (
    !w.active ||
    !w.milkDuty ||
    w.hands.some(Boolean) ||
    w.dirty.some(Boolean)
  )
    return
  if (dock.some(expired)) return ['撤旧奶', '收奶', 0]
  if (shelf.some(expired) && (dock.length || s.dairy.eta !== null))
    return ['撤旧奶', '奶架', 0]
  if (dock.length && available > 0) return ['搬鲜奶', '收奶', 0]
  if (w.milkOrders) {
    const id = milkPurchase(s)
    if (id === '缺款') w.caseHeld = '鲜奶'
    else if (id) return [id === '订奶' ? '订大盒奶' : '订小盒奶', id, 0]
  }
}
