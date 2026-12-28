import { withdrawPortions } from './fruit-receiver.js'
import { fruitWindow } from './freshness.js'
import { lotStamp } from './fruit-cooling.js'
import { storedPortions } from './melon.js'
import { itemFor, recipe } from './drinks.js'
import { tapRate } from './brew.js'
import { bulk, checkAt, checkSeconds, schedule } from './pickup.js'

// Game seconds from the first cut, also used for newly opened slice packs.
export const citrusLife = 240

// A bag already on the counter keeps its place in the check queue.
export function serviceAt(s, order, bag, jobs) {
  if (order.riderAt == null && order.pickupAt == null && !bulk(order))
    return s.time
  return checkAt(s, order, bag, jobs)
}

export function serviceTimes(s) {
  let jobs
  return (o, bag) =>
    serviceAt(
      s,
      o,
      bag,
      o.riderAt != null || o.pickupAt != null || bulk(o)
        ? (jobs ??= schedule(s))
        : undefined,
    )
}

// Select only within the physical container. The player can still use
// the oldest portion if none reach pickup, e.g. to relabel for a walk-in.
function fruitIndex(s, c, lots) {
  const label = c.label
  const o = label && !label.void && s.book.queue.find((o) => o.id === label.id)
  if (!o || !lots.length) return 0
  const at = serviceAt(s, o)
  // A group cup still needs its fruit crushed and the balance drawn.
  // Prefer a batch that covers a one-second pounding allowance plus the
  // tap and check. Keep the earlier option for a faster manual handoff.
  const r = recipe(label)
  if (bulk(o) && r?.fruit && !c.fruit && typeof lots[0] === 'number') {
    const draw = Math.max(0, r.tea - (c.tea || 0)) / tapRate(s)
    const finish = Math.max(at, s.time + 1 + draw + checkSeconds)
    const viable = lots.findIndex((until) => until > finish)
    if (viable >= 0) return viable
  }
  return lots.findIndex((l) => (l.until ?? l) > at)
}

export function fruitHint(s, c, lots) {
  const i = fruitIndex(s, c, lots)
  if (i < 0) return null
  return i > 0 ? ' · 留临期给早客' : ''
}

function waitingLine(s, c, kind) {
  const l = c?.label
  if (
    !l ||
    l.void ||
    c.lid ||
    c[kind] ||
    c.stale ||
    c.tainted ||
    c.until <= s.time
  )
    return
  const order = s.book.queue.find((o) => o.id === l.id)
  const line = order && itemFor(order, l.n)
  if (!line || line.done || !recipe(line)[kind]) return
  const at = serviceAt(s, order)
  const life = kind === 'fruit' ? fruitWindow : citrusLife
  if (c.until <= at || at >= s.time + life) return
  return at
}

export function rushSlices(s, c) {
  const ready = s.citrus?.ready
  if (!ready?.length || ready[0].day !== s.day || ready[0].until <= s.time)
    return false
  const at = waitingLine(s, c, 'lemon')
  return at != null && ready.every((l) => l.until <= at)
}

// The other hand must hold the affected ticket. Never empty a batch on
// behalf of a worker, and never suggest waste if a usable portion is nearby.
export function freeFruitSlot(s, h) {
  const c = s.hands[1 - h]
  if (
    s.hands[h] ||
    !s.melon ||
    s.fruitDates[0] <= s.time ||
    storedPortions(s) < 10
  )
    return false
  const at = waitingLine(s, c, 'fruit')
  if (
    at == null ||
    s.fruitDates.some((t) => t > at) ||
    s.prep.catchDates.some((t) => t > at)
  )
    return false
  return ![s.partner, s.staff, s.prepper].some((w) =>
    w?.hands.some((t) => t?.tool === '瓜盆' && t.dates.some((d) => d > at)),
  )
}

export function withdrawalStamp(s, h) {
  const stamp = lotStamp(s)
  if (!freeFruitSlot(s, h)) return stamp
  const l = s.hands[1 - h].label
  return [stamp, s.melon, l.id, l.n].join('/')
}

export function lotHint(s, id, clock) {
  if (id !== '加瓜' && id !== '柠檬片') return ''
  const melon = id === '加瓜'
  const lots = melon ? s.fruitDates : s.citrus?.ready
  if (!lots?.length || (lots[0].until ?? lots[0]) <= s.time) return ''
  const lines = []
  for (const [h, c] of s.hands.entries()) {
    if (!c?.label || c.lid || c.tool || (melon ? c.fruit : c.lemon)) continue
    const i = fruitIndex(s, c, lots)
    if (!i) continue
    const key = h ? '右手' : '左手'
    lines.push(
      i < 0
        ? key +
            '这批撑不到核单' +
            (melon
              ? freeFruitSlot(s, 1 - h)
                ? ' · Shift + 空手弃1份腾位'
                : ''
              : rushSlices(s, c)
                ? ' · Shift + 持杯手拆包 ¥1.20'
                : '')
        : key +
            '取第' +
            (i + 1) +
            '份 · ' +
            clock(lots[i].until ?? lots[i]) +
            ' 前用完',
    )
  }
  return lines.join(' · ')
}

export function takeFruitLot(s, c, lots) {
  const i = fruitIndex(s, c, lots)
  return withdrawPortions(s, lots, Math.max(0, i), 1)[0]
}

export function uncovered(demand, lots) {
  // Earliest viable expiry first. Hold shelf stock and dry bags in
  // reserve for the customers who arrive after the open lots expire.
  const stock = lots
    .filter((l) => l.amount > 0)
    .sort((a, b) => a.until - b.until)
  let i = 0,
    left = stock[0]?.amount,
    missing = 0
  for (const { at, need } of demand.sort((a, b) => a.at - b.at)) {
    let rest = need
    while (rest > 0 && i < stock.length) {
      if (stock[i].until > at) {
        const used = Math.min(left, rest)
        rest -= used
        left -= used
        if (left) break
      }
      left = stock[++i]?.amount
    }
    missing += rest
  }
  return missing
}
