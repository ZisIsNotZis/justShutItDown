import { serviceTimes } from './lot-plan.js'
import { arrived, rinsing, isBasket } from './citrus-stock.js'
import { staleCitrus, citrusLife } from './citrus-prep.js'
import { rackFull } from './cardboard.js'
import {
  boardLeft,
  miniPrice,
  yieldOf,
  nextShelf,
  preferBasket,
  shortForConsignment,
} from './melon-lots.js'
import { ticketGap } from './ticket-gap.js'
import { fruitWindow } from './freshness.js'
import { allHands } from './hands.js'
import { cutBlocked, storedPortions } from './melon.js'

import { caseBalance } from './case-budget.js'
import { caseCost, needsCupCase } from './cup-stock.js'
import { cratePrice, melonOpeningCost } from './supply.js'

export function toggleMelonOrders(s) {
  const w = s.prepper
  if (!w) return '先请小禾'
  w.melonOrders = !w.melonOrders
  if (!w.melonOrders) return '小禾：订瓜交回给你，我照常搬箱洗切。'
  w.receive = w.fruitPrep = true
  return '小禾：我来订瓜、收货洗切。差一两份订小瓜，整箱最多订三箱。'
}

// Leave the last whole melon as a buffer during delivery. Never place
// another order while the last crate or a loose melon is changing hands.
export function melonPurchase(s, report) {
  const w = s.prepper
  const b = s.supply
  if (
    !w?.active ||
    !w.melonOrders ||
    !w.receive ||
    !w.fruitPrep ||
    b.eta !== null ||
    !s.book.queue.length
  )
    return
  const unpaid = shortForConsignment(s) && nextShelf(s, true) === '取瓜'
  if (!unpaid && b.stock + (b.spare || 0) > 1) return
  if (
    [...allHands(s), ...w.hands, ...(s.staff?.hands ?? [])].some(
      (c) => c?.tool === '整瓜' || c?.tool === '瓜箱',
    )
  )
    return
  const last = b.stock ? b.stockLots?.[0] : b.spareLots?.[0]
  if (last?.through < s.day) return
  const staged =
    (!unpaid && (b.stock || b.spare) ? yieldOf(last) : 0) +
    (b.mini && !(b.mini.through < s.day) ? 2 : 0) +
    (s.prep.sink ? yieldOf(s.prep.sink) : 0) +
    boardLeft(s.prep.board)
  const missing = fruitShortfall(s) - staged
  if (missing <= 0) return
  // Do not spend the money needed to take the last consigned melon
  // from the front basket. Replan once it has actually been paid for.
  const cash = caseBalance(s) - (!unpaid && last?.due ? melonOpeningCost : 0)
  if (missing <= 2 && !b.mini && fruitGap(s, 'fruit') - staged <= 2) {
    if (cash >= miniPrice) return '订小瓜'
    if (report && !last?.due) report.caseHeld ??= '小瓜'
    return
  }
  if (cash < cratePrice * 100) {
    if (last?.due) return
    if (report) report.caseHeld ??= '瓜'
    return
  }
  // A ten-portion starter crate leaves cash for the pending cup case.
  const cups = w.cupOrders && needsCupCase(s) ? caseCost : 0
  return missing > 20 && cash - cups >= cratePrice * 300 ? '订三箱' : '订瓜'
}

export function switchPrep(s, receive = false) {
  const w = s.prepper ?? s.staff
  if (!w) return '先请店员'
  if (receive && w === s.prepper) {
    w.receive = !w.receive
    if (!w.receive) delete w.melonOrders
    if (w.receive) w.fruitPrep = true
    return w.receive
      ? '小禾：你下单，我搬箱洗切。'
      : '小禾：收货你来，我接着洗切。'
  }
  w.fruitPrep = !w.fruitPrep
  if (!w.fruitPrep) {
    delete w.receive
    delete w.melonOrders
  }
  if (s.prepper)
    return w.fruitPrep ? '小禾：我来洗切。' : '小禾：你自己切，送瓜看旁边的牌。'
  return w.fruitPrep
    ? '阿满：接了单缺瓜我来切。筐空了你补。'
    : '阿满：备瓜交还给你。'
}

// Count outstanding fruit drinks, including mixed tickets. A valid fruit
// portion already in a cup is committed, even while waiting for its label.
export function fruitShortfall(s) {
  return missingPortions(s, 'fruit')
}
export function lemonShortfall(s) {
  return missingPortions(s, 'lemon')
}
function missingPortions(s, kind, timedOnly = false) {
  const life = kind === 'fruit' ? fruitWindow : citrusLife
  const when = serviceTimes(s)
  const orders = s.book.queue.filter((o) => {
    const at = when(o)
    if (at >= s.time + life) return false
    if (!timedOnly) return true
    return (
      (o.pickupAt != null || o.riderAt != null) &&
      !s.fruitDates.some((until) => until > at)
    )
  })
  return fruitGap(s, kind, orders)
}
export function fruitGap(s, kind, orders = s.book.queue) {
  if (!orders.length) return 0
  const lots = []
  if (kind === 'fruit') {
    const add = (dates) => {
      for (const until of dates) lots.push({ amount: 1, until })
    }
    add(s.fruitDates)
    add(s.prep.catchDates)
    for (const c of [
      ...allHands(s),
      ...(s.staff?.hands ?? []),
      ...(s.prepper?.hands ?? []),
    ])
      if (c?.tool === '瓜盆') add(c.dates)
  } else {
    for (const b of s.citrus?.ready ?? [])
      if (!staleCitrus(s, b)) lots.push({ amount: 1, until: b.until })
  }
  return ticketGap(s, orders, kind, 0, lots)
}

// A running cutter commits the remaining portions before they land. Only
// overlap the next wash when both the order and the worktop can absorb it.
function canStageNext(s) {
  const p = s.prep
  if (!p.cutter?.on || !p.board || cutBlocked(s, s.time)) return false
  const remaining = boardLeft(p.board)
  return (
    p.rinds + Number(p.board.cuts < 2) < 4 &&
    storedPortions(s) + remaining <= 5 &&
    fruitShortfall(s) > remaining
  )
}

export function carryFruit(s, fruit) {
  const { board } = s.prep
  const sink = s.prep.sink || s.citrusStock?.place === 'sink'
  const target = fruit.washed ? '切瓜' : '洗瓜'
  const busy = fruit.washed ? board : sink
  if (
    busy ||
    !fruitShortfall(s) ||
    (!fruit.washed && board && !canStageNext(s))
  ) {
    if (s.supply.stock < 2) return ['退整瓜', '取瓜', 0]
    if (!sink) return ['放回洗瓜池', '洗瓜', 0]
    if (!(s.supply.spare >= 2)) return ['退到后架', '存瓜', 0]
    return ['先腾个瓜筐位置！', null]
  }
  return [fruit.washed ? '上砧板' : '放瓜冲洗', target, 0]
}

// Warn while the front still has portions, before the next melon is needed.
export function needsPeelRun(s) {
  const w = s.prepper
  return (
    w?.active &&
    w.fruitPrep &&
    !w.collection &&
    !w.autoClean &&
    s.prep.rinds >= 4 &&
    !s.prep.board &&
    fruitShortfall(s) > 0
  )
}

export function prepJob(s, w) {
  if (!w.fruitPrep || w.dirty[0]) return
  const p = s.prep
  const order = w === s.prepper && melonPurchase(s, w)
  if (order && !p.board?.cuts) return ['代订西瓜', order, 0]
  if (p.board && !p.cutter?.on) {
    if (!p.board.cuts && !fruitShortfall(s)) return
    const blocked = cutBlocked(s, s.time)
    if (blocked) return [blocked + '！', null]
    return ['手切西瓜', '切瓜', 0]
  }
  if (p.board) {
    // Bagging shares the same pair of hands. Keep the runner available for pickup.
    if (w.bagging) return
    if (!canStageNext(s)) return
    if (p.sink) return p.sink.remaining ? ['等冲洗', '洗瓜', 0] : undefined
  }
  if (!fruitShortfall(s)) return
  if (s.fruitDates[0] <= s.time) return ['加瓜台有过期瓜！', null]
  if (p.catchDates[0] <= s.time) return ['接瓜盒有过期瓜！', null]
  // Leave room for a whole melon during an ordinary rush. If every
  // portion misses a pending pickup, even one new slice can unblock it.
  const stored = storedPortions(s)
  if (stored >= 10) return
  if (stored > 5 && !missingPortions(s, 'fruit', true)) return
  if (p.rinds >= 4) return ['皮桶满了，帮忙清一下！', null]
  if (p.sink) return [p.sink.remaining ? '等冲洗' : '取净瓜', '洗瓜', 0]
  if (s.citrusStock?.place === 'sink') return ['洗瓜池有柠檬筐！', null]
  if (allHands(s).some((c) => c?.tool === '整瓜')) return
  const shelf = nextShelf(s, true)
  if (preferBasket(s, shelf, fruitShortfall(s)))
    return s.supply.mini.eta ? ['等小瓜到货', null] : ['后架取瓜', '取小瓜', 0]
  if (shelf === '取瓜' && shortForConsignment(s))
    return ['寄售瓜要五块，钱不够！', null]
  if (shelf) return [shelf === '存瓜' ? '后架取瓜' : '取整瓜', shelf, 0]
  if (s.supply.stock) return ['瓜筐有过期瓜！', null]
  if (s.supply.spare) return ['后架有过期瓜！', null]
  if (rackFull(s)) return ['左墙纸板满了，送后门！', null]
  if (s.supply.eta === 0 && s.supply.dockThrough < s.day)
    return ['后门过期瓜箱先退掉！', null]
  if (
    w === s.prepper &&
    w.receive &&
    s.supply.eta === 0 &&
    !w.dirty[1] &&
    !allHands(s).some((c) => c?.tool === '瓜箱')
  )
    return ['搬瓜箱', '收货', 0]
  if (s.supply.eta > 0 && w.receive) return ['等瓜到后门', null]
  return [s.supply.eta === 0 ? '后门的瓜帮我搬一下！' : '筐里没瓜了！', null]
}

// Only the owner buys citrus. Once a basket is in flight, park it safely
// even if duty changes, or a player finishes the order in the meantime.
export function basketJob(s, w) {
  const held = w.hands[0]
  if (!isBasket(held)) return
  if (held.dayWashed === s.day) return ['装净果筐', '柠檬架', 0]
  if (
    !w.active ||
    !w.fruitPrep ||
    !w.receive ||
    s.prep.sink ||
    !lemonShortfall(s)
  )
    return s.citrusReserve && held.through >= s.day
      ? ['放回隔夜筐', '柠檬架', 0]
      : ['退柠檬筐', '收柠檬', 0]
  return ['整筐冲洗', '洗瓜', 0]
}

export function citrusJob(s, w) {
  if (w !== s.prepper || !w.fruitPrep || w.dirty[0]) return
  const b = s.citrusStock,
    p = s.citrus
  if (b?.place === 'sink' && w.receive && !rinsing(s, b))
    return ['取净果筐', '洗瓜', 0]
  if (!lemonShortfall(s) || p?.wash || p?.motor) return
  if (staleCitrus(s, p?.ready[0]) || staleCitrus(s, p?.fruit))
    return ['柠檬片过期了，清一下！', null]
  if (p?.ready.length === 3) return
  if (p?.fruit) return ['切柠檬', '续切柠檬', 0]
  if (!b) return ['柠檬没了，后门订筐或直接拆包！', null]
  if (b.through < s.day) return ['柠檬筐过期了，得退货！', null]
  if (b.place === 'rack' && b.dayWashed === s.day)
    return ['切柠檬', '切柠檬', 0]
  if (b.place === 'hand') return
  if (b.place === 'sink')
    return w.receive ? ['等冲洗', '洗瓜', 0] : ['洗好的柠檬请放上架！', null]
  if (b.place === 'dock' && !arrived(s, b)) return ['等柠檬到货', null]
  if (!w.receive) return ['柠檬还没洗，右键备瓜牌我来搬！', null]
  if (s.prep.sink || allHands(s).some((c) => c?.tool === '整瓜' && !c.washed))
    return ['等洗瓜池', null]
  return b.place === 'rack'
    ? ['取隔夜筐', '柠檬架', 0]
    : ['收柠檬筐', '收柠檬', 0]
}
