import { arrived, dockBasket } from './citrus-stock.js'
import { lot, stockChange } from './stock-value.js'
import { money } from './cash.js'

export const items = {
  melon: '大瓜',
  mini: '小瓜',
  lemon: '柠檬',
  milk: '大盒奶',
  small: '小盒奶',
  dry: '干珠',
}
const keys = Object.keys(items)

// Inventory leaves this pool on prep (board, opening a carton, pot, lemon
// cutter) or physical removal. Tea and consigned milk/pearls are charged
// on use, so they never enter this pool. Whole melons may be put back.
export function rawCounts(s) {
  const b = s.supply || {},
    m = s.dairy,
    d = s.dry
  const crates = b.eta == null ? 0 : (b.crates ?? 1)
  const mini = (b.stockLots || [])
    .concat(b.spareLots || [])
    .filter((x) => x.mini).length
  const n = {
    melon:
      (b.stock || 0) + (b.spare || 0) + 2 * crates - (b.consigned || 0) - mini,
    mini: mini + Number(!!b.mini),
    lemon: (s.citrusStock?.count || 0) + (s.citrusReserve?.count || 0),
    milk: 0,
    small: 0,
    dry: d ? d.count - d.consigned + (d.dock || 0) : 0,
  }
  const carton = (c) => {
    if (!c.consigned) n[c.small ? 'small' : 'milk']++
  }
  const whole = (c) => {
    if (c && !c.unpaid) n[c.mini ? 'mini' : 'melon']++
  }
  if (m) {
    m.shelf.forEach(carton)
    m.dock.forEach(carton)
    if (m.eta != null) n[m.small ? 'small' : 'milk'] += 2
  }
  whole(s.prep?.sink)
  for (const hands of new Set([
    s.hands,
    s.partner?.hands,
    s.prepper?.hands,
    s.staff?.hands,
  ])) {
    for (const c of hands || []) {
      if (c?.tool === '整瓜') whole(c)
      if (c?.tool === '瓜箱') n.melon += 2
      if (c?.tool === '柠檬筐') n.lemon += c.count
      if (c?.tool === '奶盒') carton(c)
      if (c?.tool === '干珠盒') n.dry += c.count
    }
  }
  return n
}

export function openingIngredients(s) {
  const n = rawCounts(s),
    prior = s.history?.[0]
  const rows = prior?.day === s.day - 1 && prior.ingredients?.rows
  return Object.fromEntries(
    keys.map((k) => {
      const last = rows?.[k]
      const cents = n[k] === 0 ? 0 : last?.left === n[k] ? last.value : null
      return [k, { start: n[k], cents, bought: 0, paid: 0 }]
    }),
  )
}
function balanceRows(s) {
  const opening = s.ledger.rawLots
  if (!opening || s.ledger.legacy) return
  const n = rawCounts(s),
    rows = {}
  let paid = 0,
    expense = 0,
    value = 0,
    partial = false
  for (const k of keys) {
    const a = opening[k]
    const row = a && lot(a.start, a.cents, a.bought, a.paid, n[k])
    if (!row) {
      partial = true
      continue
    }
    rows[k] = row
    paid += row.paid
    expense += row.expense
    value += row.value
  }

  return partial
    ? { rows, partial }
    : { rows, paid, expense, value, change: paid - expense }
}

export function ingredients(s) {
  const log = balanceRows(s)
  if (log) log.alerts = shelfRisk(s, log.rows)
  return log
}

export function showIngredients(days, net, add, line) {
  const logs = days.map((d) => d.ingredients)
  if (
    logs.some(
      (r, i) => !r || days[i].legacy || (i && days[i].day !== days[0].day - i),
    )
  )
    return
  if (logs.some((r) => r.partial)) {
    add('small', '原料期初成本或数量不全，暂不折算。')
    return
  }
  const total = (k) => logs.reduce((v, r) => v + r[k], 0)
  if (!total('paid') && !total('expense') && !logs[0].value) return
  line('瓜果、盒奶、干珠 · 含在途', money(total('paid')), 'dash')
  for (const k of keys) {
    const left = logs[0].rows[k].left
    const used = logs.reduce((v, r) => v + r.rows[k].used, 0)
    if (!used && !left) continue
    line(
      items[k] + ' · 出 ' + used + ' 余 ' + left,
      money(logs.reduce((v, r) => v + r.rows[k].expense, 0)),
    )
  }
  line('领用及报废', money(total('expense')))
  line('未加工余货', money(logs[0].value))
  for (const r of logs[0].alerts ?? [])
    add('small', '第 ' + days[0].day + ' 天货架 · ' + riskText(r))
  const change = stockChange(days)
  if (change != null) line('原料和包装调整后', money(net + change), 'total')
  add(
    'small',
    '瓜上板、柠檬进刀、奶开盒、干珠下锅或撤掉坏货时计出库。茶按投料扣，寄售奶和干珠按用量扣。折算不改赌约，未扣折旧和店主工钱。',
  )
}

// Readers see shelf and receiving positions only. An expired carton has
// already lost its usefulness but leaves the book on physical withdrawal.
function shelfRisk(s, rows) {
  if (!s.rack) return
  const groups = new Map()
  function scan(location, k, item, count = 1) {
    if (
      !item ||
      item.through == null ||
      item.through > s.day ||
      item.consigned ||
      item.due ||
      count <= 0
    )
      return
    const id = location + k + Number(item.through < s.day)
    const g = groups.get(id) ?? {
      location,
      k,
      expired: item.through < s.day,
      n: 0,
    }
    g.n += count
    groups.set(id, g)
  }
  for (const c of s.dairy.shelf) scan('奶架', c.small ? 'small' : 'milk', c)
  for (const c of s.dairy.dock) scan('收奶柜', c.small ? 'small' : 'milk', c)
  const b = s.supply
  for (const key of ['stock', 'spare']) {
    for (const c of (b[key + 'Lots'] || []).slice(0, b[key] || 0))
      scan(key === 'stock' ? '前筐' : '后架', c.mini ? 'mini' : 'melon', c)
  }
  if (b.eta === 0)
    scan(
      '后门',
      'melon',
      { through: b.dockThrough },
      2 * (b.crates ?? 1) - (b.stock ? 0 : b.consigned || 0),
    )
  if (b.mini?.eta === 0) scan('黄篮', 'mini', b.mini)
  const front = s.citrusStock
  if (front?.place === 'rack') scan('前架', 'lemon', front, front.count)
  const dock = dockBasket(s)
  if (dock && arrived(s, dock)) scan('后门', 'lemon', dock, dock.count)
  if (!groups.size) return

  rows ??= balanceRows(s)?.rows
  const alerts = []
  for (const g of groups.values()) {
    const row = rows?.[g.k]
    if (!row || g.n > row.left) continue
    const loss = Math.round((row.value * g.n) / row.left)
    alerts.push({ ...g, loss })
  }
  return alerts.sort(
    (a, b) => Number(b.expired) - Number(a.expired) || b.loss - a.loss,
  )
}
export function riskText(r) {
  return (
    r.location +
    items[r.k] +
    ' ×' +
    r.n +
    (r.expired ? ' 已过期，先撤' : ' 今到期') +
    ' · 约 ' +
    money(r.loss)
  )
}
export function riskHint(s) {
  if (!s.rack) return
  const risk = shelfRisk(s)?.[0]
  return risk && riskText(risk)
}
