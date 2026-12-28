import { addMilkCups } from './milk-portions.js'
import { bulk, capacity, checkSeconds, schedule } from './pickup.js'
import { blackStage, planRedCups, redLife } from './black-pot-state.js'
import { redIndices } from './red-route.js'
import { allHands } from './hands.js'
import { itemFor, recipe } from './drinks.js'
import { mixReceiver } from './mix-receiver.js'
import { serviceTimes, uncovered } from './lot-plan.js'

// Deduct committed cups first. Only the remaining demand can compete for
// loose stock. A short-lived batch may only cover walk-ins.
export function ticketGap(s, orders, field, covered, lots = [], committed) {
  const demand = new Map()
  const red = field === 'blackTea'
  if (red) field = 'tea'
  function required(line) {
    if (field === 'sugar') return line.sugar || 0
    const r = recipe(line)
    if (field === 'coldSeal') return r.hot ? 0 : 1
    return field === 'tea' && !!r.black !== red ? 0 : r[field] || 0
  }
  const when = serviceTimes(s)
  let total = 0
  for (const o of orders) {
    let need = 0
    if (o.items) {
      for (const line of o.items) if (!line.done) need += required(line)
    } else need = o.left * required(o)
    if (!need) continue
    const at = when(o)
    demand.set(o.id, { o, at, need })
    total += need
  }
  if (total <= covered) return 0
  const tails = field === 'milk' ? addMilkCups(s, lots, true) : []
  const pending = []
  const seen = new Set()
  const fruit = field === 'fruit' || field === 'lemon'
  const mix =
    (field === 'milk' ||
      field === 'fruit' ||
      field === 'tea' ||
      field === 'sugar') &&
    s.blender?.mix
  const receiver = mix?.[field] && mixReceiver(s)
  if (
    fruit &&
    mix?.fruit &&
    !receiver &&
    !s.blender.source &&
    !mix.stale &&
    !mix.tainted
  )
    lots.push({ amount: 1, until: mix.until ?? Infinity })
  for (const obj of [
    ...allHands(s),
    ...(s.staff?.hands ?? []),
    ...(s.prepper?.hands ?? []),
    ...s.slots,
    ...Object.values(s.bays),
    s.blender?.cup,
  ]) {
    if (!obj) continue
    for (const c of obj.cups ?? [obj]) {
      const l = c.label
      if (l?.void || c.stale || c.tainted) continue
      if (!l) {
        if (fruit && c[field])
          lots.push({ amount: 1, until: c.until ?? Infinity })
        continue
      }
      const target = demand.get(l.id)
      if (!target) continue
      pending.push({ target, c, l, obj })
      const until = Math.min(
        c.until ?? Infinity,
        c.slushUntil ?? Infinity,
        c === receiver ? (mix.until ?? Infinity) : Infinity,
        c === receiver ? (mix.slushUntil ?? Infinity) : Infinity,
      )
      if (
        until > target.at &&
        until <=
          target.at + (Math.ceil(target.o.left / capacity) - 1) * checkSeconds
      )
        target.short = true
    }
  }
  // Placed bags keep their actual check. For loose cups assume the
  // remaining ticket sequence, including cups that don't use this stock.
  let jobs
  for (const target of demand.values()) {
    const { o, at } = target
    if (!bulk(o) || o.left <= capacity) continue
    const last = at + (Math.ceil(o.left / capacity) - 1) * checkSeconds
    if (
      !target.short &&
      !lots.some((l) => l.amount && l.until > at && l.until <= last)
    )
      continue
    const placed = new Map()
    for (const job of (jobs ??= schedule(s))) {
      if (job.order !== o) continue
      for (const cup of s.bays[job.key].cups) placed.set(cup.label.n, job.at)
    }
    const byNumber = new Map(),
      windows = new Map()
    const indices = o.groupRed && o.items ? redIndices(o.items) : null
    let loose = 0
    for (let i = 0; i < o.qty; i++) {
      const n = (indices ? indices[i] : i) + 1
      const line = itemFor(o, n)
      if (!line || line.done) continue
      const end =
        placed.get(n) ?? at + Math.floor(loose++ / capacity) * checkSeconds
      const need = required(line)
      if (!need) continue
      if (!windows.has(end)) windows.set(end, { at: end, need: 0 })
      const slot = windows.get(end)
      slot.need += need
      byNumber.set(n, slot)
    }
    if (loose + placed.size === o.left) {
      target.byNumber = byNumber
      target.windows = [...windows.values()]
    }
  }
  for (const { target, c, l, obj } of pending) {
    const slot = target.byNumber?.get(l.n) ?? target
    const at =
      slot !== target ? slot.at : obj.cups ? when(target.o, obj) : target.at
    if (c.until <= at || c.slushUntil <= at) continue
    // During both strokes the liquid is held by the jar. Match it to
    // the actual receiving cup, even after a change of hands or sticker.
    let amount =
      c === receiver && (mix.until ?? Infinity) > at && !(mix.slushUntil <= at)
        ? mix[field]
        : c.dose?.field === field
          ? c.dose.to
          : c[field]
    // The pump charges when the job is queued, even behind a milk dose.
    if (field === 'sugar' && c.nextDose?.field === field) amount = c.nextDose.to
    if (field === 'coldSeal') {
      // Both a snap lid and a film already in its clamp cover this ticket.
      const i = c === s.slots[11] ? 11 : c === s.slots[12] ? 12 : -1
      amount = Number(!!(c.lid || (i >= 0 && s.shaker?.jobs[i]?.press)))
    }
    if (!amount) continue
    const line = itemFor(target.o, l.n)
    const key = l.id + '/' + l.n
    if (!line || line.done || seen.has(key)) continue
    if (field === 'tea') {
      const r = recipe(line)
      if (c.mixedTea || !!r.black !== red || !!c.black !== red) continue
      if (amount > r.tea + r.tolerance) continue
      if (amount >= r.tea - r.tolerance) amount = r.tea
    }
    if (tails.length && amount < required(line) && !c.lid && !c.shakes && !c.blended) {
      const tail = tails.find(t => t.until > at && t.amount === required(line) - amount)
      if (tail) {
        amount += tail.amount
        tail.amount = 0
      }
    }
    committed?.set(key, Math.min(required(line), amount))
    seen.add(key)
    slot.need -= Math.min(required(line), amount)
  }
  const windows = [...demand.values()].flatMap((t) => t.windows ?? [t])
  return Math.max(0, uncovered(windows, lots) - covered)
}

// Plan whole doses until a player actually reserves the tail. Keep ticket numbers
// when grouping flavours so a dose in a labelled cup is credited once.
export function pendingRedPots(s) {
  const filled = new Map()
  if (!ticketGap(s, s.book.queue, 'blackTea', 0, [], filled)) return 0
  const plan = { redPots: 0 }
  const when = serviceTimes(s)
  const b = s.blackPot
  if (['浸泡中', '提篮', '可接茶'].includes(blackStage(s))) plan.redLeft = b.ml
  for (const o of s.book.queue) {
    if (!o.left) continue
    const at = when(o)
    const indices = o.groupRed && o.items ? redIndices(o.items) : null
    let remaining = o.left
    for (let i = 0; i < o.qty && remaining; i++) {
      const n = (indices ? indices[i] : i) + 1
      const line = itemFor(o, n)
      if (!line || line.done) continue
      const bag = bulk(o) ? Math.floor((o.left - remaining) / capacity) : 0
      remaining--
      const r = recipe(line)
      if (!r.black) continue
      const need = r.tea - (filled.get(o.id + '/' + n) ?? 0)
      if (!need) continue
      if (
        !plan.redPots &&
        plan.redLeft &&
        (b.until ?? b.ready + redLife) <= at + bag * checkSeconds
      )
        plan.redLeft = 0
      planRedCups(plan, need, 1)
    }
  }
  return plan.redPots
}
