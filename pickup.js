import { collectionClock } from './wait-deadline.js'
import { milkSlots, nextCarton, openedLife } from './milk-lots.js'
import { cubeLife } from './cup-ice.js'
import { recipe, hotEnough, warmSeconds, itemFor, errorFor } from './drinks.js'
import { needsSeal } from './bag-seal.js'
import { missingStraws } from './straws.js'
import { chase } from './century.js'
// One person checks one bag at a time. Riders and reservations still need
// their entire order. An office runner can leave with each full bag.
export const capacity = 4
export const checkSeconds = 3
// Aim to leave the last quarter of the ice intact at collection.
// Foam, layered pours and blends need their own process timing.
export function iceDelay(s, o, c) {
  if (
    o?.pickupAt == null ||
    c?.label?.id !== o.id ||
    !c.label.ice ||
    c.label.void ||
    c.ice ||
    c.lid ||
    c.tainted ||
    c.stale
  )
    return 0
  const r = recipe(c.label)
  if (!r || r.foam || r.blended || r.layered) return 0
  const at = checkAt(s, o)
  if (c.until <= at) return 0
  return Math.max(0, Math.ceil(at - s.time - cubeLife * 0.75 - 1e-8))
}
export function bulk(o) {
  return o?.qty > capacity && (o.admin || o.pickupAt != null)
}
// A started bag still reserves a whole fold for its own order.
export function foldsNeeded(s, includeBulk) {
  const bags = new Set([
    ...s.hands,
    ...(s.partner?.hands ?? []),
    ...(s.staff?.hands ?? []),
    ...(s.prepper?.hands ?? []),
    ...Object.values(s.bays),
  ])
  const started = new Map()
  let need = 0
  for (const b of bags) {
    if (b?.tool !== '打包袋') continue
    if (!b.cups.length) need--
    else {
      const id = b.cups[0].label.id
      started.set(id, (started.get(id) ?? 0) + 1)
    }
  }
  for (const o of s.book.queue) {
    if (
      !o.left ||
      (o.pickupAt == null && o.riderAt == null && !(includeBulk && bulk(o)))
    )
      continue
    need += Math.max(
      0,
      Math.ceil(o.left / bagTarget(o)) - (started.get(o.id) ?? 0),
    )
  }
  return Math.max(0, need)
}
export function bagTarget(o) {
  return bulk(o) ? Math.min(capacity, o.left) : o.left
}
export function schedule(s) {
  const jobs = []
  for (const [key, bag] of Object.entries(s.bays)) {
    if (!bag?.cups.length || bag.problem || bag.readings?.some((r) => r.held))
      continue
    const order = s.book.queue.find((o) => o.id === bag.cups[0].label.id)
    const arrival =
      order?.riderAt ?? order?.pickupAt ?? (bulk(order) ? order.start : null)
    if (
      missingStraws(order, bag) ||
      needsSeal(order, bag) ||
      arrival == null ||
      bagTarget(order) !== bag.cups.length
    )
      continue
    jobs.push({
      key,
      order,
      sequence: bag.sequence ?? 0,
      ready: Math.max(arrival, bag.placed),
    })
  }
  jobs.sort((a, b) => a.ready - b.ready || a.sequence - b.sequence)
  const free = new Map()
  for (const job of jobs) {
    const o = job.order
    job.start = Math.max(job.ready, free.get(o.id) ?? o.checkedAt ?? 0)
    job.at = job.start + checkSeconds
    free.set(o.id, job.at)
  }
  return jobs.sort((a, b) => a.at - b.at)
}
// A loose cup or a lifted bag joins the end of this guest's queue.
// Keep a placed bag's existing turn when assessing it in place.
export function checkAt(s, order, bag, jobs = schedule(s)) {
  let next = Math.max(
    s.time,
    order.pickupAt ?? order.riderAt ?? 0,
    order.checkedAt ?? 0,
  )
  for (const job of jobs) {
    if (job.order.id !== order.id) continue
    if (bag && s.bays[job.key] === bag) return job.at
    next = Math.max(next, job.at)
  }
  return next + checkSeconds
}
// Give loose cups the benefit of sealing immediately. Never tell the
// player to reheat through an ingredient expiry or block a direct handoff.
export function coolsBeforeCheck(s, c, o, packing = false) {
  if (
    !recipe(c?.label)?.hot ||
    (o?.pickupAt == null && o?.riderAt == null) ||
    (!packing && bulk(o) && o.pickupAt <= s.time && hotEnough(c, s.time))
  )
    return false
  const end = checkAt(s, o)
  if (c.until <= end) return false
  return c.lid
    ? !hotEnough(c, end)
    : warmSeconds(c, s.time) * 2 <= end - s.time + 1e-8
}
// The check clock belongs to the bag, including time queued behind an
// earlier bag for the same guest. Removing it invalidates this estimate.
export function checkCue(job, now) {
  if (job.at >= job.order.due) return '赶不上取单'
  const seconds = Math.max(0, Math.ceil(job.at - now))
  const arrival = job.order.riderAt ?? job.order.pickupAt
  const label = arrival > now ? '等人' : job.start > now ? '排队' : '核单'
  return label + ' ' + seconds + '秒'
}
export function checkAdvice(job, now) {
  const o = job.order
  const who = o.riderAt != null ? '骑手' : o.admin ? '团单' : '预订客'
  return [
    null,
    '等' +
      who +
      '核单 · ' +
      job.key +
      ' ' +
      checkCue(job, now) +
      ' · 提袋会重计',
  ]
}
export function groupStatus(s, o) {
  const bags = Object.values(s.bays).filter(
    (b) => b?.cups[0]?.label.id === o.id,
  )
  const staged = bags.reduce((n, b) => n + b.cups.length, 0)
  const last = o.handoffs?.at(-1)
  const status =
    '#' +
    o.id +
    ' 已收 ' +
    (o.qty - o.left) +
    '/' +
    o.qty +
    ' 杯 · 台上 ' +
    staged +
    ' 杯 · 按四杯装还需 ' +
    Math.ceil(o.left / capacity) +
    ' 袋'
  return (
    status +
    '\n' +
    (last
      ? '上批 ' + last.via + ' · 杯号 ' + last.numbers.join('、')
      : '甲乙位放满四杯就取，尾袋收余数') +
    (chase(s, o) ||
      (o.pickupAt != null ? '\n' + collectionClock(o, s.time) : ''))
  )
}

// Test only the proposed milk, before mixing. A reservation may be
// handed over directly unless the worker has committed to packing it.
export function milkRisk(s, c, until, bag = false) {
  if (!c?.label || c.milk || c.lid || !recipe(c.label)?.milk) return
  const o = bag && s.book.queue.find((o) => o.id === c.label.id)
  const at = o?.pickupAt != null ? checkAt(s, o) : undefined
  const risk = pickupRisk(s, { label: c.label }, until, at)
  if (risk) return '取件时奶已到期 · ' + risk
}

// Compare only cartons the player could select now. A later date stays
// behind the first lot even if it would outlast the rider.
export function cartonRisk(s, c, bag = false) {
  const shelf = s.dairy.shelf
  const next = nextCarton(shelf)
  if (!next || next.through < s.day) return
  const risk = milkRisk(s, c, s.time + openedLife(next), bag)
  if (!risk) return
  const index = shelf.findIndex(
    (pack) =>
      pack.through === next.through &&
      openedLife(pack) > 0 &&
      !milkRisk(s, c, s.time + openedLife(pack), bag),
  )
  return {
    risk: '原定第' + (shelf.indexOf(next) + 1) + '盒 · ' + risk,
    pinned: !!next.clip,
    slot: milkSlots[index],
    message:
      index < 0
        ? '同日奶都撑不到取件，先做别单'
        : '夹第' +
          (index + 1) +
          '盒（' +
          ['右格', '中格', '左格'][index] +
          '）· 开盒可用 ' +
          Math.ceil(openedLife(shelf[index])) +
          ' 秒' +
          (shelf[index].consigned ? ' · 寄售 ¥6' : ' · 已付'),
  }
}

// Earliest possible collection. A known later deadline is no guarantee
// that there will be room in a bay, or that all cups will be ready.
// Earliest direct handoff. Riders must finish the bag check.
export function earliestPickup(s, order) {
  return order.riderAt != null
    ? Math.max(order.riderAt, s.time) + checkSeconds
    : Math.max(order.pickupAt ?? 0, s.time)
}
export function pickupRisk(s, c, until = c?.until, at) {
  if (!c?.label || c.label.void || until == null || until <= s.time) return
  const order = s.book.queue.find((o) => o.id === c.label.id)
  if (!order) return
  const arrival = order.riderAt ?? order.pickupAt
  if (arrival == null) return
  const earliest = at ?? earliestPickup(s, order)
  if (c.slushUntil != null && c.slushUntil <= Math.max(s.time, earliest))
    return (
      '#' +
      order.id +
      ' 第' +
      c.label.n +
      '杯 · ' +
      (c.slushUntil <= s.time ? '冰沙已化' : '取件前冰沙会化')
    )
  if (until > earliest) return
  return (
    '#' +
    order.id +
    ' 第' +
    c.label.n +
    '杯 · ' +
    (order.riderAt != null ? '骑手' : '预订客') +
    (at != null ? '预计 ' : '最快 ') +
    Math.ceil(earliest - s.time) +
    ' 秒取，余期 ' +
    Math.floor(until - s.time) +
    ' 秒'
  )
}

// Only advise discarding for ingredient expiry when even the earliest
// permitted handoff would be too late. The rider cannot accept loose cups.
export function expiryAdvice(s, c, order) {
  if (
    !c?.lid ||
    !c.label ||
    c.label.void ||
    c.stale ||
    c.tainted ||
    c.until == null ||
    c.until <= s.time ||
    !order ||
    c.label.id !== order.id ||
    (order.riderAt == null && order.pickupAt == null) ||
    c.until > checkAt(s, order)
  )
    return
  const at = Math.max(s.time, order.pickupAt ?? 0)
  if (order.riderAt != null || c.until <= at)
    return ['倒掉', '核单前到期，回收补签']
  const line = itemFor(order, c.label.n)
  if (line && !line.done && !errorFor(c, line, at))
    return at > s.time
      ? [null, '核单前会到期，等客到直接递出餐口']
      : ['出餐', '先递这杯，等核单会到期']
}
