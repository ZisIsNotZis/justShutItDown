import { stepped, liftMark } from './paper-marks.js'
import { redIndices } from './red-route.js'
import { carryingCups } from './passing-grip.js'
import { bulk, pickupRisk } from './pickup.js'
import { cupExpired } from './freshness.js'
import {
  volume,
  brokenLayers,
  description,
  itemFor,
  recipe,
  ingredientError,
  errorFor,
} from './drinks.js'
// Every outstanding cup has one label, either queued at the printer, in a
// hand, or attached to a cup. Timestamps use the shop clock, including pauses.
export const printTime = 0.16
export const rushPrice = 12
// Keep printed stock and the ticket under the print head in place.
// Reassign only future slots. At equal deadlines, reprints for returned cups go first.
export function schedulePrint(s) {
  if (!s.rushPrinter) return
  const { roll } = s.printer
  const start = roll.findIndex((l) => l.at >= s.time + printTime - 1e-9)
  if (start < 0 || start === roll.length - 1) return
  const due = new Map(s.book.queue.map((o) => [o.id, o.due]))
  const pending = roll.slice(start)
  const slots = pending.map((l) => l.at)
  pending.sort(
    (a, b) =>
      due.get(a.id) - due.get(b.id) || Number(!!b.remake) - Number(!!a.remake),
  )
  pending.forEach((l, i) => {
    l.at = slots[i]
    roll[start + i] = l
  })
}
export function enqueue(s, o, attached) {
  const p = s.printer
  const sequence = o.groupRed && o.items ? redIndices(o.items) : null
  const start = o.items || o.handoffs || o.legacyPaid ? 0 : o.qty - o.left
  for (let i = start; i < o.qty; i++) {
    const n = (sequence ? sequence[i] : i) + 1
    const line = itemFor(o, n)
    if (!line || line.done || attached?.has(n)) continue
    p.until = Math.max(s.time, p.until) + printTime
    p.roll.push({
      id: o.id,
      n,
      qty: o.qty,
      ...(o.remakes?.[n] ? { remake: true } : {}),
      ...(o.amended ? { amended: true } : {}),
      ice: line.ice,
      drink: line.drink ?? 'melon',
      sugar: line.sugar ?? 0,
      ...(line.extraPearls && { extraPearls: true }),
      at: p.until,
    })
  }
  schedulePrint(s)
}
function physicalNumbers(s, o) {
  const pending = new Set()
  function visit(item) {
    if (item?.label?.id === o.id) pending.add(item.label.n)
    for (const l of item?.strip ?? []) if (l.id === o.id) pending.add(l.n)
    for (const c of item?.cups ?? []) visit(c)
  }
  for (const item of [
    ...s.slots,
    s.blender?.cup,
    ...s.hands,
    ...(s.partner?.hands ?? []),
    ...(s.staff?.hands ?? []),
    ...Object.values(s.bays),
  ])
    visit(item)
  return pending
}
export function install(s) {
  delete s.shoeMarks
  s.printer = { until: 0, roll: [] }
  for (const o of s.book.queue) enqueue(s, o, physicalNumbers(s, o))
}
export function describe(l) {
  return (
    (l.remake ? '补签 #' : '#') +
    l.id +
    ' · ' +
    l.n +
    '/' +
    l.qty +
    ' ' +
    description(l)
  )
}
function available(s, l) {
  const order = s.book.queue.find((o) => o.id === l.id)
  const line = order && itemFor(order, l.n)
  return line && !line.done
}
export function expire(s, id) {
  const p = s.printer
  if (s.shoeMarks) for (const l of p.roll) if (l.id === id) liftMark(s, l)
  p.roll = p.roll.filter((l) => l.id !== id)
  // Cancelled jobs must not leave empty time slots in the print queue.
  let at = s.time
  for (const l of p.roll) {
    if (l.at <= s.time) continue
    at = l.at = Math.min(l.at, at + printTime)
  }
  p.until = at
  for (const item of [
    ...s.slots,
    s.blender?.cup,
    ...s.hands,
    ...(s.partner?.hands ?? []),
    ...(s.staff?.hands ?? []),
    ...Object.values(s.bays),
  ]) {
    for (const cup of item?.cups ?? [])
      if (cup.label.id === id) cup.label.void = true
    if (item?.label?.id === id) item.label.void = true
    if (item?.tool === '标签' && item.strip[0].id === id)
      for (const l of item.strip) l.void = true
  }
}
function returnLabel(s, l, batch = false) {
  if (!available(s, l)) return
  s.printer.until = Math.max(s.time, s.printer.until) + printTime
  if (s.book.queue.find((o) => o.id === l.id)?.remakes?.[l.n]) l.remake = true
  delete l.scuffed
  l.at = s.printer.until
  s.printer.roll.push(l)
  if (!batch) schedulePrint(s)
}
export function reprintMarked(s, h) {
  if (s.hands[h]) return '空手换掉有鞋印的签'
  const dirty = s.printer.roll.filter((l) => stepped(s, l))
  if (!dirty.length) return '卷上没有鞋印'
  s.printer.roll = s.printer.roll.filter((l) => !stepped(s, l))
  for (const l of dirty) {
    liftMark(s, l)
    returnLabel(s, l, true)
  }
  schedulePrint(s)
  s.ledger.reprintedMarks = (s.ledger.reprintedMarks || 0) + dirty.length
  return '已排补印 ' + dirty.length + ' 张 · 别再踩回去了'
}
export function returnCupLabel(s, item) {
  if (item?.label) returnLabel(s, item.label)
}
// The clip indexes printed paper only. Group numbers follow recipe lines
// rather than the order of remaining tickets, so pulling one won't reorder the clip.
function clipKey(l) {
  return [
    l.id,
    l.drink,
    l.sugar,
    Number(l.ice),
    Number(!!l.extraPearls),
    Number(!!l.remake),
  ].join('/')
}
export function clips(s) {
  const groups = new Map()
  for (const l of s.printer.roll) {
    if (l.at > s.time) continue
    const key = clipKey(l)
    if (!groups.has(key)) groups.set(key, { key, first: l, count: 0 })
    groups.get(key).count++
  }
  return [...groups.values()]
}

function take(s, h, match, single = false) {
  const item = s.hands[h],
    roll = s.printer.roll
  const strip = []
  for (let i = 0; i < roll.length && strip.length < (item || single ? 1 : 5);) {
    const l = roll[i]
    if (l.at <= s.time && match(l)) strip.push(...roll.splice(i, 1))
    else i++
  }
  for (const l of strip) liftMark(s, l)
  if (!strip.length) return '这组签已取走'
  const order = s.book.queue.find((o) => o.id === strip[0].id)
  if (order?.askIce) delete order.askIce
  if (order?.drink === 'blackMilk' || order?.drink === 'blackPearl')
    order.teaFixed = true
  if (item) item.label = strip[0]
  else s.hands[h] = { tool: '标签', strip, count: strip.length }
  if (strip.some((l) => l.scuffed))
    return item
      ? '外签有鞋印 · 再点标签机揭签补印'
      : '这叠有鞋印 · 退回标签机可补印'
  return (item ? '贴好 ' : '撕下 ' + strip.length + ' 张 ') + describe(strip[0])
}

export function printedChoice(s, id) {
  const single = id.startsWith('选签单')
  return clips(s).find(({ first: l }) => clipId(l, { single }) === id)
}
export function takeClip(s, h, id) {
  if (s.hands[h]?.tool || s.hands[h]?.label) return '空手撕签或拿无签杯贴签'
  const single = id.startsWith('选签单')
  const choice = printedChoice(s, id)
  if (!choice) return '这组签有变，重新看夹子'
  return take(s, h, (l) => clipKey(l) === choice.key, single)
}
export function clipId(l, { single = false } = {}) {
  return (
    (single ? '选签单' : '选签') + l.id + '/' + l.n + (l.amended ? '改' : '')
  )
}
export function usePrinter(s, h) {
  const item = s.hands[h]
  if (item?.tool === '标签') {
    const valid = !item.strip[0].void
    if (valid) s.printer.roll.unshift(...item.strip)
    s.hands[h] = null
    return valid ? '余签放回取签槽' : '废签回收'
  }
  if (item?.tool) return '先腾一只手'
  if (item?.label) {
    const other = s.hands[1 - h]
    if (
      other?.tool === '标签' &&
      other.count === 1 &&
      !other.strip[0].void &&
      !item.label.void
    ) {
      const old = item.label
      item.label = other.strip[0]
      other.strip[0] = old
      return '改贴 ' + describe(item.label) + ' · 原签在另一手'
    }
    const group = s.ledger.cancelledGroup
    const removed = item.label.void
    if (group && removed && item.label.id === group.id && volume(item) === 0)
      group.peeled++
    returnCupLabel(s, item)
    delete item.label
    if (removed) return '废签已揭，不补印'
    return '已揭签，未交的会补印'
  }
  const match = printGroup(s)
  if (!match)
    return s.printer.roll.length ? '正在打印' : '没有余签，看看其他杯子'
  return take(s, h, match)
}
export function readyStrip(s) {
  const match = printGroup(s)
  return match
    ? s.printer.roll.filter((l) => l.at <= s.time && match(l)).slice(0, 5)
    : []
}
export function nextLabel(s) {
  const match = printGroup(s)
  return match && s.printer.roll.find((l) => l.at <= s.time && match(l))
}
function printGroup(s) {
  const roll = s.printer.roll
  // A short job can be torn separately even when a long roll is hanging.
  const order = s.book.queue.find((o) =>
    roll.some((l) => l.id === o.id && l.at <= s.time),
  )
  if (!order) return
  // Tear ready remakes separately so an ordinary ticket cannot silently
  // replace a disputed cup of the same flavour. Keep the physical roll intact.
  const remake = (l) => l.id === order.id && order.remakes?.[l.n]
  if (order.remakes && roll.some((l) => l.at <= s.time && remake(l)))
    return remake
  return (l) => l.id === order.id
}
export function isDoubleLabel(id) {
  return (
    typeof id === 'string' && (id === '双贴卷' || id.startsWith('双贴选签'))
  )
}
function twoTickets(s, id) {
  if (id === '双贴卷') return readyStrip(s).slice(0, 2)
  const group = printedChoice(s, id.slice(2))
  if (!group) return []
  return s.printer.roll
    .filter((l) => l.at <= s.time && clipKey(l) === group.key)
    .slice(0, 2)
}
export function labelPairStamp(s, id) {
  return JSON.stringify(
    twoTickets(s, id).map((l) => [clipKey(l), l.n, !!l.amended, l.at]),
  )
}
function rejectPair(s, tickets) {
  if (!carryingCups(s, s.hands) || s.hands.some((c) => !c || c.label))
    return '两手各拿一只无签杯'
  if (s.clean.hands.some(Boolean)) return '先洗净双手'
  if (s.hands.some((c) => c.tainted || c.stale || cupExpired(s, c)))
    return '先回收坏杯'
  if (tickets.length < 2)
    return tickets.length ? '只剩一张已印签 · 单杯点按' : '还没出签'
  if (tickets.some((l) => l.void || !available(s, l)))
    return '杯签有变，再看纸卷'
}
export function pairLabelHint(s, clip) {
  if (s.hands.some((c) => !c || c.tool || c.label)) return
  if (clip === null) return
  const tickets = twoTickets(s, clip ? '双贴' + clip : '双贴卷')
  const block = rejectPair(s, tickets)
  if (block) return block
  const [a, b] = tickets
  const heading = '空格双贴 ' + (a.remake ? '补签 #' : '#') + a.id
  if (clipKey(a) === clipKey(b))
    return heading + ' · 左 ' + a.n + ' / 右 ' + b.n + ' · ' + description(a)
  return (
    heading +
    ' · 左 ' +
    a.n +
    ' ' +
    description(a) +
    '\n右 ' +
    b.n +
    ' ' +
    description(b)
  )
}
export function doubleLabel(s, id) {
  const tickets = twoTickets(s, id)
  const block = rejectPair(s, tickets)
  if (block) return block
  // Commit both claims together. Never call usePrinter twice: the next
  // ready ticket could belong to a different order or remake run.
  const [a, b] = tickets
  for (const h of [0, 1]) take(s, h, (l) => l === tickets[h])
  s.printer.pair = {
    id: a.id,
    numbers: [a.n, b.n],
    day: s.day,
    at: s.time,
    near: !!s.printerNear,
  }
  return '双贴 #' + a.id + ' · 左 ' + a.n + ' / 右 ' + b.n
}
export function peelId(l) {
  return '手中揭签' + clipId(l).slice(2) + (l.remake ? '补' : '')
}
export function peelBlock(s, h) {
  const c = s.hands[1 - h]
  if (s.hands[h] || !c?.label || c.tool) return '空手揭另一杯的签'
  if (c.label.void || !available(s, c.label)) return '废签送回标签机'
  if (c.tainted || c.stale || cupExpired(s, c)) return '这杯得回收'
  if (s.clean.hands.some(Boolean)) return '先洗手'
  if (!carryingCups(s, s.hands)) return '先拿稳杯子'
}
export function peelLabel(s, h, id) {
  const error = peelBlock(s, h)
  if (error) return error
  const c = s.hands[1 - h],
    l = c.label
  if (id !== peelId(l)) return '杯签变了，重新核对'
  s.hands[h] = {
    tool: '标签',
    count: 1,
    strip: [l],
    lifted: { day: s.day, at: s.time, id },
  }
  delete c.label
  delete c.paste
  return '揭下 ' + describe(l) + ' · 拿另一杯点标签机换签'
}
export function handLabelBlock(s, h) {
  const paper = s.hands[h],
    c = s.hands[1 - h]
  if (!paper?.strip?.length) return '先撕一张签'
  if (paper.strip[0].void) return '订单已取消，送回标签机'
  if (!c || c.tool) return '另一手先拿杯'
  if (c.label) return '杯上有签，拿到标签机换签'
  if (c.tainted || c.stale || cupExpired(s, c)) return '这杯得回收'
  if (s.clean.hands.some(Boolean)) return '先洗手'
  if (c.atBlender || c.dose) return '等另一手收回'
}
export function handLabel(s, h) {
  const error = handLabelBlock(s, h)
  if (error) return error
  const c = s.hands[1 - h]
  const result = stick(s, h, c)
  c.paste = { day: s.day, at: s.time, h, id: c.label.id, n: c.label.n }
  return result
}
export function stick(s, h, target) {
  const item = s.hands[h]
  if (item.strip[0].void) return '订单已取消，送回标签机'
  if (!target) return '先放杯'
  if (target.stale) return '隔夜饮品，先回收'
  if (target.label) return '杯上有签，拿到标签机揭下'
  target.label = item.strip.shift()
  if (!--item.count) s.hands[h] = null
  return '贴好 ' + describe(target.label)
}

// In old saves only the outstanding labels survive an out-of-order handoff.
export function recoverPrinter(s) {
  // Older rolls lack the return mark. Leave printed positions and any
  // active print head intact when recovering that day's dispute tickets.
  let marked = false
  for (const o of s.book.queue) {
    if (!o.remakes) continue
    for (const l of s.printer.roll) {
      if (l.id === o.id && o.remakes[l.n] && !l.remake) {
        l.remake = true
        marked = true
      }
    }
  }
  if (marked) schedulePrint(s)
  for (const o of s.book.queue) {
    if (!bulk(o) || o.left === o.qty || o.handoffs || o.legacyPaid) continue
    const pending = physicalNumbers(s, o)
    for (const l of s.printer.roll) if (l.id === o.id) pending.add(l.n)
    if (pending.size === o.left)
      o.legacyPaid = Array.from({ length: o.qty }, (_, i) => i + 1).filter(
        (n) => !pending.has(n),
      )
  }
}

// Advice follows physical paper. Never reserve a ticket or inspect a teammate's hand.
export function rescueHand(s) {
  const broken = s.hands.findIndex(brokenLayers)
  return broken >= 0
    ? broken
    : s.hands.findIndex(
        (c) =>
          c?.lid && c.label && !c.label.void && ingredientError(c, c.label),
      )
}
export function rescueHint(s, selected, h = rescueHand(s)) {
  if (h < 0) return
  const c = s.hands[h],
    other = s.hands[1 - h]
  if (c.tainted || c.stale || cupExpired(s, c)) return '这杯得回收'
  if (c.burstPearls) return '珍珠锤裂了，回收重做'
  const reason = brokenLayers(c) ? '雪线已混' : ingredientError(c, c.label)
  const shaken = { ...c, shakes: 4 }
  const matches = (l) => {
    const r = recipe(l)
    return (
      !l.void &&
      (!errorFor(c, l, s.time) ||
        (r.milk && !r.layered && !errorFor(shaken, l, s.time))) &&
      available(s, l) &&
      !pickupRisk(s, { label: l, until: c.until })
    )
  }
  const cupButton = h ? '右键' : '左键',
    freeButton = h ? '左键' : '右键'
  if (other?.strip?.length === 1 && matches(other.strip[0])) {
    return '对准标签机 · ' + cupButton + '换签，' + freeButton + '退签'
  }
  if (other?.strip) {
    if (other.count > 1)
      return '连签先用' + freeButton + '点标签机退回，再去上方单撕'
    return '签不匹配或来不及交 · ' + freeButton + '点标签机退签'
  }
  let match
  for (const l of s.printer.roll) {
    if (l.at > s.time || !matches(l)) continue
    match ??= l
    if (clipId(l) === selected) {
      match = l
      break
    }
  }
  if (!match) {
    return reason + ' · 选签夹暂无合适的签'
  }
  const target = '#' + match.id + '-' + match.n
  if (other)
    return reason + ' · 先腾出' + (h ? '左' : '右') + '手，选签夹找 ' + target
  return (
    reason +
    ' · ' +
    (selected === clipId(match)
      ? '标签机上方 Shift + ' + freeButton + ' 单撕 '
      : '标签机上方滚轮翻到 ') +
    target
  )
}
