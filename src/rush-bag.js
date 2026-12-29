import { brewSize } from './tea-portions.js'
import { teaLitres } from './tea-stock.js'
import { bulk, bagTarget, schedule, capacity } from './pickup.js'
import { nextLabel } from './labels.js'
import { ingredientError, errorFor, itemFor, recipe, warmSeconds } from './drinks.js'
import { flagged, lastCall } from './freshness.js'
import { weightHold } from './bag-scale.js'

// Coaching thresholds, never extensions to an ingredient's deadline.
const refillWindow = 75
// A tea refill and a pearl refill in one bag can outlast the first cup.
// Allow a longer warning than for a single top-up. Only recommend a
// fresh batch if all remaining labels fit without an extra litre.
const doubleRefillWindow = 90
// A whole bag can be split across the shelf, worker and pickup bay.
// Give it another half minute of planning margin only if every missing
// ticket is accounted for in a filled cup. Never assume a lost label is tea.
const pipelineWindow = doubleRefillWindow + 30
function precedingBag(s, o, labels) {
  if (
    !s.staff?.active ||
    !s.staff.bagging ||
    o.left - labels.length !== capacity
  )
    return false
  const seen = new Set(labels.map((l) => l.n))
  if (seen.size !== labels.length) return false
  for (const c of [
    ...s.slots,
    ...s.staff.hands,
    ...Object.values(s.bays).flatMap((b) => b?.cups ?? []),
  ]) {
    const l = c?.label
    if (!l || l.id !== o.id || !c.tea || flagged(s, c)) continue
    const line = itemFor(o, l.n)
    if (!line || line.done || l.drink !== line.drink || seen.has(l.n))
      return false
    const r = recipe(line)
    if (!r || r.black || Math.abs(c.tea - r.tea) > r.tolerance) return false
    seen.add(l.n)
  }
  return seen.size === o.left
}
function refillAdvice(s, line, onlyPending) {
  const o = s.book.queue[0]
  if (
    !bulk(o) ||
    s.book.queue.length !== 1 ||
    o.left < 2 ||
    s.reserve?.tea ||
    s.reserve?.brew ||
    s.kitchen.tray?.left
  )
    return
  const labels = s.printer.roll.filter((l) => !l.void && l.id === o.id)
  if (s.slots[1]?.label === line && !s.slots[1].tea) labels.unshift(line)
  if (labels[0]?.n !== line.n || line.id !== o.id) return
  const pending = labels.length !== o.left
  if (onlyPending && !pending) return
  if (
    pending
      ? !precedingBag(s, o, labels)
      : s.teaDate - s.time > doubleRefillWindow
  )
    return
  let ml = 0,
    bagTea = 0,
    scoops = 0
  for (const [i, l] of labels.entries()) {
    const drink = recipe(l)
    if (!drink || drink.black || !drink.tea) return
    ml += drink.tea
    if (i < capacity) {
      bagTea += drink.tea
      scoops += drink.pearls || 0
    }
  }
  const litres = brewSize(s, ml)
  if (
    bagTea <= s.tea ||
    scoops <= s.kitchen.pot.left ||
    litres > 3 ||
    litres > teaLitres(s.leaves) ||
    litres !== brewSize(s, ml - s.tea)
  )
    return
  return (
    (pending ? '上袋还没交，下一袋' : o.left <= capacity ? '末袋' : '这袋') +
    '要补珍珠 · 旧茶只剩 ' +
    Math.ceil(s.teaDate - s.time) +
    ' 秒，按住排茶后泡 ' +
    litres +
    ' 升也够'
  )
}
export function tailAdvice(s, line = nextLabel(s), onlyPending = false) {
  if (
    !line ||
    s.open ||
    s.jug?.running ||
    s.reserve?.flow ||
    !(s.tea > 0) ||
    s.teaDate <= s.time ||
    !(s.teaDate - s.time <= pipelineWindow)
  )
    return
  const r = recipe(line)
  if (r.black || !r.tea) return
  if (onlyPending || s.tea > r.tolerance || s.teaDate - s.time > refillWindow)
    return refillAdvice(s, line, onlyPending)
  if (s.tea < r.tea)
    return (
      '桶底约剩 ' +
      Math.ceil(s.tea) +
      ' ml · 续接沿用旧期限，余 ' +
      Math.ceil(s.teaDate - s.time) +
      ' 秒 · 可按住排茶'
    )
}
export function handoffOrder(s, bag) {
  if (!bag?.cups?.length || bag.problem || weightHold(bag)) return
  const id = bag.cups[0].label?.id
  const o = s.book.queue.find((t) => t.id === id)
  if (
    !bulk(o) ||
    o.riderAt != null ||
    o.pickupAt > s.time ||
    o.due <= s.time ||
    bag.cups.length > bagTarget(o)
  )
    return
  for (const c of bag.cups) {
    const line = itemFor(o, c.label?.n)
    if (
      !c.lid ||
      c.label?.id !== id ||
      flagged(s, c) ||
      !line ||
      line.done ||
      errorFor(c, line, s.time)
    )
      return
  }
  return o
}
// Match the texture checks in errorFor. Changing a ticket must not
// carry an unrelated texture clock into the new drink's trip estimate.
export function handoffDeadline(s, c) {
  const r = recipe(c.label)
  const order = s.book.queue.find((o) => o.id === c.label?.id)
  const expiry = Math.min(c.until ?? Infinity, order?.due ?? Infinity)
  if (r?.hot) return Math.min(expiry, s.time + warmSeconds(c, s.time))
  if (r?.foam) return Math.min(expiry, c.foamUntil ?? Infinity)
  if (r?.icePortions) return Math.min(expiry, c.slushUntil ?? Infinity)
  return expiry
}
export function earlyHandoff(s, bag) {
  if (s.open || s.jug?.running || s.reserve?.flow) return
  const o = handoffOrder(s, bag)
  if (!o) return
  const id = o.id
  const deadline = (c) => handoffDeadline(s, c)
  const first = bag.cups.reduce((a, c) => (deadline(c) < deadline(a) ? c : a))
  const end = deadline(first)
  const left = end - s.time
  if (!(left > 0 && left <= refillWindow)) return
  const full = bag.cups.length === bagTarget(o)
  if (full) {
    // A bag that will clear in time should stay put, even when queued.
    const bay = Object.keys(s.bays).find((k) => s.bays[k] === bag)
    if (bay) {
      const job = schedule(s).find((j) => j.key === bay)
      if (!job || job.at < end) return
    } else if (!s.hands.includes(bag) || left > lastCall) return
  }
  // A ticket already on the tap pad has left the printer. Count only
  // ingredients still missing from that cup before splitting a bag.
  const pad = s.slots[1]
  const staged = pad?.label?.id === id && !flagged(s, pad) ? pad : null
  const next = staged?.label ?? nextLabel(s)
  const r = next?.id === id && recipe(next)
  const refill =
    !full &&
    !staged?.lid &&
    !r?.black &&
    r?.pearls > s.kitchen.pot.left + (staged?.pearls || 0) &&
    s.tea + (staged?.tea || 0) < r.tea - r.tolerance
  if (!full && !refill && left > lastCall) return
  // A finished cup in the other hand needs no refill. Let it join the
  // partial bag before calling for a trip, unless time is already tight.
  if (
    !full &&
    left > lastCall &&
    Object.values(s.bays).includes(bag) &&
    s.hands.some(
      (c) =>
        c?.lid && c.label?.id === id && handoffOrder(s, { cups: [c] }) === o,
    )
  )
    return
  // A nearby prepared base only needs ice, a lid and a few strokes.
  // Keep eight seconds in reserve for a handoff, never delay a full bag.
  if (!full && end === first.foamUntil && left > 8 &&
      recipe(first.label)?.black &&
      [...s.hands, ...s.slots].some(c =>
        c?.label?.id === id && !flagged(s, c) && recipe(c.label)?.foam &&
        !ingredientError({ ...c, ice: true }, c.label))) return
  const seconds = Math.ceil(left)
  return {
    deadline: end,
    seconds,
    text:
      '第' +
      first.label.n +
      (end === o.due
        ? '杯所在订单还剩'
        : end === first.foamUntil
          ? '杯泡沫余'
          : end === first.slushUntil
            ? '杯冰沙余'
            : end < (first.until ?? Infinity)
              ? '杯余温'
              : '杯余') +
      seconds +
      '秒 · ' +
      (full
        ? '别等核单，'
        : refill
          ? (staged ? '阀下第' + next.n + '杯' : '下张签') + '缺茶和珠，'
          : '') +
      '可提袋先递出餐口',
  }
}

// Only suggest an immediate handoff when the actual ticket would pass.
// A late rider still requires a complete sealed bag.
export function urgentCup(s, c) {
  if (s.open || s.jug?.running || s.reserve?.flow) return false
  return urgentDelivery(s, c)
}

// A staff member already carrying a sealed cup can walk to the window
// while the person operating the tap stays behind.
export function urgentDelivery(s, c) {
  if (
    !c?.lid ||
    !c.label ||
    flagged(s, c) ||
    handoffDeadline(s, c) > s.time + lastCall
  )
    return false
  const o = s.book.queue.find((o) => o.id === c.label.id)
  if (
    !bulk(o) ||
    o.riderAt != null ||
    o.pickupAt > s.time ||
    !(o.due > s.time) ||
    !o.left
  )
    return false
  const line = itemFor(o, c.label.n)
  return !!line && !line.done && !errorFor(c, line, s.time)
}

export function urgentPair(s, bagHand) {
  const bag = s.hands[bagHand],
    cup = s.hands[1 - bagHand]
  if (bag?.tool !== '打包袋' || !urgentCup(s, cup) || !earlyHandoff(s, bag))
    return
  const bagFirst = bag.cups.some(
    (c) => handoffDeadline(s, c) <= handoffDeadline(s, cup),
  )
  const first = bagFirst ? bagHand : 1 - bagHand
  return (
    (first ? '右键' : '左键') +
    (bagFirst ? '先递临期袋' : '先递临期杯') +
    '，再' +
    (first ? '左键' : '右键') +
    (bagFirst ? '交单杯' : '交袋')
  )
}
