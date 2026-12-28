import { waitDeadline } from './wait-deadline.js'
import { flagged, cupExpired } from './freshness.js'
import { bulk, schedule } from './pickup.js'
// Only new requests can be turned away. Paid handoffs, including partial
// group pickups, free capacity immediately. Tickets are never split.
export const limits = [2, 4, 8, 0]
// Count paid handoffs, including staff deliveries and partial bags. Keep a
// bounded window on the register, never infer sales from cups or stock.
export function recordDelivery(s, cups) {
  if (!s.prepPage) return
  const b = s.book
  if (b.deliveries?.day !== s.day || !b.deliveries)
    b.deliveries = { day: s.day, since: s.time, events: [] }
  const d = b.deliveries
  d.events = d.events.filter((e) => e.at > s.time - 60)
  const last = d.events.at(-1)
  if (last?.at === s.time) last.cups += cups
  else if (cups) d.events.push({ at: s.time, cups })
}
export function deliveryReadout(s, plan) {
  if (!s.prepPage || s.phase !== 'service' || !s.book.queue.length) return
  const d = s.book.deliveries
  const full = d && d.day === s.day && s.time - d.since >= 60
  const recent = full
    ? d.events.reduce((n, e) => (e.at > s.time - 60 ? n + e.cups : n), 0)
    : null
  const { tight: t, spare } = plan ?? deadlinePlan(s)
  if (!t || t.left <= 0) return
  const required = Math.floor((60 * t.cups) / t.left) + 1
  const behind = full && recent < required
  const margin = s.book.margin || 0
  const short = s.book.secondsPerCup && spare <= margin
  const urgent = short && (behind || spare <= -s.book.secondsPerCup)
  const status = spare <= 0 ? '按本档已无余量' : '机动时间吃紧'
  const warning = urgent ? status + ' · Tab 查单' : ''
  const detail =
    (full ? '近 60 秒实交 ' + recent + ' 杯' : '实交记录未满 60 秒') +
    ' · ' +
    (t.left >= 60
      ? '每分钟目标 ' + required + ' 杯（按整杯算）'
      : '先看眼前 ' + t.cups + ' 杯的期限') +
    (short ? ' · ' + status + (s.book.accepting ? '，新散单暂不接' : '') : '')
  return { recent, required, warning, detail }
}
export function outstanding(book) {
  return book.queue.reduce((cups, o) => cups + o.left, 0)
}
// A live booking earns one place for a single walk-in. Spare places
// don't accumulate, and turning the key cannot reuse paid cups.
function pace(book) {
  if (!book.paced || !book.limit) return
  const groups = book.queue.filter(bulk)
  if (!groups.length) return
  const left = (o) =>
    Math.max(0, book.limit - (o.qty - o.left - (o.lastSide ?? 0)))
  const source = groups.find((o) => !left(o))
  return { source, remaining: Math.min(...groups.map(left)) }
}
function paceRow(s) {
  const rows = (s.ledger.pacing ??= {})
  return (rows[s.book.limit] ??= {
    admitted: 0,
    sold: 0,
    cents: 0,
    cancelled: 0,
    away: 0,
    cups: 0,
  })
}
const margins = [0, 15, 30, 60]
function timedKey(b) {
  const key = b.margin ? b.secondsPerCup + '+' + b.margin : b.secondsPerCup
  return b.protectWait ? key + '~' : key
}
export function timedReceipt(s, o) {
  return s.ledger.timedIntake?.[o.intakeKey ?? o.budgetAtEntry]
}
export function cycleMargin(s, h) {
  if (!s.book.secondsPerCup) return '先按每杯用时接单'
  if (s.hands[h]) return '空手设置机动时间'
  const b = s.book
  b.margin = margins[(margins.indexOf(b.margin ?? 0) + 1) % margins.length]
  return b.margin
    ? '整队留 ' + b.margin + ' 秒机动 · 不改已接单'
    : '取消机动时间 · 仍按每杯用时接单'
}
export function toggleWait(s, h) {
  if (!s.book.secondsPerCup) return '先按每杯用时接单'
  if (s.hands[h]) return '空手设置接单条件'
  s.book.protectWait = !s.book.protectWait
  return s.book.protectWait
    ? '保口碑 · 预计有人久等就谢绝新单'
    : '恢复按取消时限接单'
}
function timedRow(s) {
  const rows = (s.ledger.timedIntake ??= {})
  return (rows[timedKey(s.book)] ??= {
    accepted: 0,
    away: 0,
    sold: 0,
    cancelled: 0,
    cents: 0,
  })
}
export function admitSide(s, order) {
  const book = s.book
  if (order.admin || order.pickupAt != null) return
  if (book.secondsPerCup) {
    order.budgetAtEntry = book.secondsPerCup
    if (book.margin || book.protectWait) order.intakeKey = timedKey(book)
    timedRow(s).accepted += order.qty
    return
  }
  const source = pace(book)?.source
  if (source) {
    source.lastSide = source.qty - source.left
    order.paceAtEntry = book.limit
    paceRow(s).admitted++
  }
}
export function setLimit(s, h, n, paced = false) {
  if (s.hands[h]) return '空手操作限流键'
  if (!limits.includes(n)) return '请选择屏幕上的杯数'
  delete s.book.secondsPerCup
  delete s.book.margin
  delete s.book.protectWait
  s.book.limit = n
  if (paced && n) s.book.paced = true
  else delete s.book.paced
  if (s.book.paced)
    return (
      '已设团单优先 · 全店共用，次日沿用' +
      (s.book.accepting ? '' : ' · 接单尚未开启')
    )
  return (
    (n ? '待交限 ' + n + ' 杯 · 已接单照做' : '已取消杯数限制') +
    (s.book.accepting ? '' : ' · 接单尚未开启')
  )
}
export const budgets = [25, 35, 15]
export const fastBudgets = [12, 10, 8]
const allBudgets = [...budgets, ...fastBudgets]
export function cycleBudget(s, h, fast = false) {
  const options = fast ? fastBudgets : budgets
  if (s.hands[h]) return '空手设置接单用时'
  if (!s.prepPage) return '先装备料屏，再按每杯用时接单'
  const b = s.book
  b.limit = 0
  delete b.paced
  b.secondsPerCup =
    options[(options.indexOf(b.secondsPerCup) + 1) % options.length]
  return (
    '每杯预留 ' + b.secondsPerCup + ' 秒 · 按到期顺序估算，来不及就谢绝新单'
  )
}
// Project outstanding work in deadline order. A late pickup may leave
// enough time for a quick walk-in before it. Existing work is never dropped.
// Only bags actually scheduled at a pickup bay can free hands. The
// customer checks them in parallel, but must still beat the deadline.
// Don't inspect hidden recipe errors. A failed check restores the work.
export function timeEstimate(s, extra) {
  const { spare, packed } = deadlinePlan(s, extra)
  return { spare, packed }
}
export function deadlinePlan(s, extra) {
  let tight = null,
    cups = 0
  const queue = extra ? [...s.book.queue, extra] : [...s.book.queue]
  queue.sort((a, b) => a.due - b.due)
  let waitRisk
  function checkWait(o, at) {
    const slack = waitDeadline(o) - at
    if (Number.isFinite(slack) && (!waitRisk || slack < waitRisk.slack))
      waitRisk = { id: o.id, slack }
  }
  const staged = new Map()
  let finish = s.time,
    spare = Infinity,
    packed = 0
  for (const { order, key, at } of schedule(s)) {
    const { cups } = s.bays[key]
    if (
      cups.some(
        (c) =>
          flagged(s, c) ||
          cupExpired(s, c, at) ||
          c.foamUntil <= at ||
          c.slushUntil <= at,
      )
    )
      continue
    checkWait(order, at)
    spare = Math.min(spare, order.due - at)
    if (at >= order.due) continue
    staged.set(order, (staged.get(order) ?? 0) + cups.length)
    packed += cups.length
  }
  for (const o of queue) {
    const work = o.left - (staged.get(o) ?? 0)
    if (work <= 0) continue
    cups += work
    const left = o.due - s.time
    if (!tight || left / cups <= tight.rate)
      tight = { id: o.id, cups, left, rate: left / cups }
    finish += work * (s.book.secondsPerCup ?? 0)
    checkWait(o, finish)
    spare = Math.min(spare, o.due - finish)
  }
  return { spare, packed, tight, waitRisk }
}
export function pressureLine(s, plan) {
  if (!s.prepPage || !s.book.queue.length) return ''
  const { tight: t, packed } = plan ?? deadlinePlan(s)
  if (!t) return packed ? '余杯都在等核袋，留意退杯' : ''
  return (
    '最紧 #' +
    t.id +
    ' · 连同更早单，' +
    Math.floor(t.left) +
    ' 秒内交 ' +
    t.cups +
    ' 杯 · 平均每杯不到 ' +
    (Math.ceil(t.rate * 10) / 10).toFixed(1) +
    ' 秒' +
    (packed ? '（另有 ' + packed + ' 杯待核）' : '')
  )
}
// Only repeat what is on the ticket and the physical limit keys. More
// detailed time forecasts still require the prep screen.
export function bookingHint(s, id) {
  const toggle = id === '接单开关'
  const key = limits.find((n) => id === '待交限' + n)
  if ((!toggle && key == null) || s.phase !== 'service') return ''
  const b = s.book
  if (toggle && b.accepting) return ''
  const o = b.queue.find((o) => o.pickupAt != null && o.left >= 2 && !bulk(o))
  if (!o && toggle) {
    const group = b.queue.find(bulk)
    if (!group) return ''
    const label = '#' + group.id + ' 团单还差 ' + group.left + ' 杯'
    const gate = pace(b)
    if (gate)
      return label + '\n交 ' + b.limit + ' 接一 · ' +
        (gate.source ? '恢复后可接一杯散单' : '再交 ' + gate.remaining + ' 杯才接散单')
    if (b.secondsPerCup) return label + ' · 仍按每杯用时接单'
    if (b.limit) return label + ' · 待交额度余 ' + Math.max(0, b.limit - outstanding(b)) + ' 杯'
    return label + '\n散单可能插队 · 空手 Shift 点限 4，可交四杯接一杯'
  }
  if (!o) return ''
  const label =
    o.guest +
    '还差 ' +
    o.left +
    ' 杯 · 距取消 ' +
    Math.max(0, Math.ceil(o.due - s.time)) +
    ' 秒'
  const count = outstanding(b)
  if (!toggle) {
    const room = key - count
    return (
      label +
      '\n' +
      (!key
        ? '点后取消限流，已接单照做'
        : room > 0
          ? '点后还能接 ' + room + ' 杯散单，整单要放得下'
          : '点后先交 ' + (1 - room) + ' 杯，才腾得出一杯散单的位置')
    )
  }
  if (b.secondsPerCup || pace(b)) return label
  if (b.limit && b.limit <= count)
    return label + '\n已限 ' + b.limit + ' 杯 · 恢复后暂不接新散单'
  const cap = limits.find((n) => n === count)
  return (
    label +
    '\n散单可能排到前面' +
    (cap ? ' · 可先点限 ' + cap + ' 杯' : ' · 可先做完预约')
  )
}

export function intakeStatus(s, forecast) {
  const n = s.book.limit
  const lost = s.ledger.diverted
  const count = outstanding(s.book)
  const plan = s.book.secondsPerCup && (forecast ?? deadlinePlan(s))
  const gate = pace(s.book)
  return (
    '待交 ' +
    count +
    ' 杯 · ' +
    (s.book.secondsPerCup
      ? '每杯留 ' +
        s.book.secondsPerCup +
        ' 秒' +
        (s.book.margin ? ' · 整队留 ' + s.book.margin + ' 秒机动' : '') +
        (s.book.protectWait ? ' · 保口碑' : '') +
        (plan.waitRisk?.slack < 0
          ? ' · #' +
            plan.waitRisk.id +
            ' 预计超久等线 ' +
            Math.ceil(-plan.waitRisk.slack) +
            ' 秒'
          : '') +
        (count ? ' · 最紧余量 ' + Math.floor(plan.spare) + ' 秒' : '') +
        (plan.packed ? ' · 取餐台待核 ' + plan.packed + ' 杯不占制作时间' : '')
      : gate
        ? '团单交 ' +
          n +
          ' 杯接一杯 · ' +
          (gate.source ? '可接一杯' : '还要交 ' + gate.remaining + ' 杯')
        : n
          ? (s.book.paced ? '团单交 ' + n + ' 接一 · 平时限 ' : '限 ') +
            n +
            ' 杯 · 额度余 ' +
            Math.max(0, n - count) +
            ' 杯'
          : '不限杯数') +
    (lost ? ' · 已让走 ' + lost.orders + ' 单 ' + lost.cups + ' 杯' : '') +
    (s.ledger.fullAway
      ? '\n满单流失 ' +
        s.ledger.fullAway.orders +
        ' 单 ' +
        s.ledger.fullAway.cups +
        ' 杯'
      : '') +
    (s.ledger.fromTail ? ' · 候补接入 ' + s.ledger.fromTail + ' 单' : '')
  )
}
export function divert(s, qty, due, start = s.time) {
  const b = s.book
  const gate = pace(b)
  if (b.secondsPerCup) {
    const { spare, waitRisk } = deadlinePlan(s, { left: qty, due, start })
    if (spare > (b.margin || 0)) {
      if (!b.protectWait || !(waitRisk?.slack < 0)) return false
      const row = timedRow(s)
      row.waitAway = (row.waitAway || 0) + qty
    } else if (spare > 0) {
      const row = timedRow(s)
      row.buffered = (row.buffered || 0) + qty
    }
    timedRow(s).away += qty
    const row = (s.ledger.timeAway ??= { orders: 0, cups: 0 })
    row.orders++
    row.cups += qty
  } else if (
    gate
      ? gate.source && qty === 1
      : !b.limit || outstanding(b) + qty <= b.limit
  )
    return false
  if (gate) {
    const row = paceRow(s)
    row.away++
    row.cups += qty
  }
  const loss = (s.ledger.diverted ??= { orders: 0, cups: 0 })
  loss.orders++
  loss.cups += qty
  return true
}
export function limitKeys(sign) {
  const keys = limits.map((n, i) => {
    const key = (bg, fg, paced = false, text) =>
      sign(
        text ??
          (paced ? '交 ' + n + ' 接一' : n ? '限 ' + n + ' 杯' : '不限杯数'),
        2.065 + i * 0.28,
        1.273,
        0.302,
        0.273,
        0.103,
        bg,
        fg,
        '待交限' + n,
      )
    return {
      n,
      timed: n
        ? []
        : allBudgets.map((t) => key('#ffce43', '#193d34', false, t + ' 秒/杯')),
      paceKey: n ? key('#ffce43', '#193d34', true) : null,
      off: key('#14584e', '#fff5de'),
      on: key('#ffce43', '#193d34'),
    }
  })
  return (book) => {
    for (const { n, on, off, paceKey, timed } of keys) {
      off.visible = n !== (book.limit ?? 0)
      if (paceKey) paceKey.visible = !off.visible && !!book.paced
      timed.forEach(
        (k, i) => (k.visible = book.secondsPerCup === allBudgets[i]),
      )
      on.visible = !off.visible && !paceKey?.visible && !book.secondsPerCup
    }
  }
}

export const counterCapacity = 5
export function waitingNote(s) {
  const w = s.book.waiting
  if (!w) return ''
  return (
    '队尾候补 · ' +
    w.guest +
    ' ' +
    w.qty +
    ' 杯 · 还等 ' +
    Math.max(0, Math.ceil(w.leaveAt - s.time)) +
    ' 秒'
  )
}
export function walkAway(s, qty) {
  const lost = (s.ledger.fullAway ??= { orders: 0, cups: 0 })
  lost.orders++
  lost.cups += qty
}

// Offset from opening, same earliest-deadline order as the live register.
// Do not count bags from this shift or assume future walk-ins.
export function openingPace(promises, seconds) {
  let cups = 0, target, late, missed
  for (const order of [...promises].sort((a,b) => a.due - b.due)) {
    cups += order.qty
    const until = waitDeadline(order)
    const point = { guest: order.guest, cups, until, due: order.due }
    const tighter = target && (seconds
      ? until - cups * seconds < target.until - target.cups * seconds
      : until / cups < target.until / target.cups)
    if (!target || tighter) target = point
    if (seconds && seconds * cups > until) late ??= point
    if (seconds && seconds * cups >= order.due) missed ??= point
  }
  if (target) return { target, seconds, late, missed }
}
