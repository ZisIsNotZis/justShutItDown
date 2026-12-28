import { sweepTicket } from './sweep-ticket.js'
import { fixedCount } from './layout.js'
import { itemFor, description, cupRanges } from './drinks.js'

// This is a local view of the tickets. Neither player reserves the paper.
export function orderFinder() {
  let day,
    id,
    rows = []
  function update(s) {
    if (day !== s.day) rows = []
    if (
      day !== s.day ||
      (!s.rushPrinter && !s.jug?.scales && !s.bagScale) ||
      !s.book.queue.some((o) => o.id === id)
    )
      id = undefined
    day = s.day
    return id
  }
  function display(s, expanded) {
    if (!expanded || (!s.rushPrinter && !s.jug?.scales && !s.bagScale)) {
      rows = []
      return rows
    }
    // A faster arrival may move a row. Its shortcut must not move too.
    rows = rows.map((id) =>
      s.book.queue.some((o) => o.id === id) ? id : undefined,
    )
    for (const o of s.book.queue) {
      if (rows.includes(o.id)) continue
      const hole = rows.indexOf(undefined)
      rows[hole < 0 ? rows.length : hole] = o.id
    }
    return s.book.queue.map((o) => rows.indexOf(o.id) + 1)
  }
  function choose(s, number) {
    if (!rows.length || day !== s.day) return false
    const next = rows[number - 1]
    if (number && (next == null || !s.book.queue.some((o) => o.id === next)))
      return false
    id = next === id ? undefined : next
    return true
  }
  return { update, display, choose }
}

export function padMatches(s, i, id) {
  if (id == null || !s.jug?.scales || i < 3 || i >= fixedCount) return false
  const l = s.slots[i]?.label
  if (!l || l.void || l.id !== id) return false
  return !l.scuffed && !!sweepTicket(s, { label: l })
}

// A linked band sees exposed ink on its own hand. Bag slips count. The other
// worker's fingers and the ordinary pads are outside its field of view.
export function wristNumbers(s, item, id) {
  if (id == null || !item || !s.rushPrinter) return []
  if (item.tool === '打包袋') {
    if (!s.bagScale || !item.slip) return []
    return item.cups.flatMap(({ label }) =>
      label?.id === id &&
      item.slip.includes(label.n) &&
      sweepTicket(s, { label })
        ? [label.n]
        : [],
    )
  }
  const labels =
    item.tool === '标签'
      ? item.strip
      : !item.tool && item.label
        ? [item.label]
        : []
  return labels
    .filter((l) => l.id === id && !l.scuffed && sweepTicket(s, { label: l }))
    .map((l) => l.n)
}

// Snapshots put the local pair first. Keep physical seat numbers stable
// on both clients and in the host's cancellation record.
function visitBands(s, id, seat, visit) {
  if (!s.rushPrinter || !s.bands) return
  for (const index of [0, 1]) {
    const hands = index === seat ? s.hands : s.partner?.hands
    if (!hands || !s.bands[index]) continue
    for (const [h, item] of hands.entries()) {
      const numbers = wristNumbers(s, item, id)
      if (numbers.length)
        visit(
          index +
            1 +
            '号位' +
            (h ? '右手' : '左手') +
            (item.strip ? '签' : item.slip ? '袋签' : '杯'),
          numbers,
          item,
        )
    }
  }
}

export function finderLine(s, id, seat = 0) {
  if (id == null) return ''
  const text = ['找 #' + id]
  if (s.rushPrinter) {
    let ready = 0,
      pending = 0
    for (const l of s.printer.roll)
      if (l.id === id && !l.void) {
        if (l.at <= s.time) ready++
        else pending++
      }
    text.push('夹上 ' + ready + ' 张' + (pending ? ' · 待印 ' + pending : ''))
  }
  if (s.jug?.scales) {
    let left = 0,
      right = 0
    for (let i = 3; i < fixedCount; i++)
      if (padMatches(s, i, id)) {
        if (i < 8) left++
        else right++
      }
    text.push('黄灯 左' + left + ' 右' + right)
  }
  if (s.bagScale) {
    const hits = []
    for (const [bay, bag] of Object.entries(s.bays)) {
      const rows = bagReadings(bag, id)
      if (rows.length)
        hits.push(
          bay +
            rows
              .map((r) => r.n + (r.held ? '!' : r.slip ? '签' : ''))
              .join('、') +
            '号',
        )
    }
    text.push(hits.length ? hits.join(' ') : '袋内无读数')
  }
  visitBands(s, id, seat, (place, numbers, item) =>
    text.push(
      place +
        ' ' +
        (item.slip
          ? numbers
              .map(
                (n) =>
                  n +
                  (item.readings?.some((r) => r.n === n && r.held) ? '!' : ''),
              )
              .join('、')
          : cupRanges(numbers)),
    ),
  )
  return text.join(' · ')
}

// A station knows the change in load only for cups added on this scale.
// A returning bag can also identify cups by number, without their weights.
export function bagReadings(bag, id) {
  if (id == null || !bag) return []
  const rows = [...(bag.readings ?? [])]
  for (const n of bag.slip ?? [])
    if (!rows.some((r) => r.n === n)) rows.push({ n, slip: true })
  return rows.filter((r) =>
    bag.cups.some(
      (c) => !c.label.void && c.label.id === id && c.label.n === r.n,
    ),
  )
}

// Compare the till's unpaid lines with installed readers only. A loose
// ticket outside band coverage and a cup on an unpowered pad both go unread.
export function reconcileTickets(s, id, seat = 0) {
  if (id == null || (!s.rushPrinter && !s.jug?.scales && !s.bagScale)) return ''
  const o = s.book.queue.find((o) => o.id === id)
  if (!o || o.qty < 2) return ''
  const seen = ticketLocations(s, id, seat)
  const groups = new Map()
  for (let n = 1; n <= o.qty; n++) {
    const line = itemFor(o, n)
    if (!line || line.done) continue
    const { place, priority } = seen.get(n) ?? { place: '未读到', priority: 0 }
    const taste = description(line)
    const key = place + ' · ' + taste
    if (!groups.has(key))
      groups.set(key, { place, priority, taste, numbers: [] })
    groups.get(key).numbers.push(n)
  }
  return [...groups.values()]
    .sort((a, b) => a.priority - b.priority)
    .map(
      ({ place, taste, numbers }) =>
        place + ' ' + cupRanges(numbers) + ' 号 · ' + taste,
    )
    .join('\n')
}

export function ticketLocations(s, id, seat = 0) {
  const seen = new Map()
  function scan(n, place, priority = 1, bay, reading) {
    seen.set(
      n,
      seen.has(n)
        ? { place: '重号待核', priority: 0 }
        : { place, priority, bay, reading },
    )
  }
  if (s.rushPrinter)
    for (const l of s.printer.roll)
      if (l.id === id && !l.void) scan(l.n, l.at <= s.time ? '签夹' : '待印', 2)
  if (s.jug?.scales)
    for (let i = 3; i < fixedCount; i++)
      if (padMatches(s, i, id))
        scan(s.slots[i].label.n, i < 8 ? '左秤' : '右秤')
  if (s.bagScale)
    for (const [key, bag] of Object.entries(s.bays))
      for (const r of bagReadings(bag, id))
        scan(
          r.n,
          key + (r.held ? '待复核' : r.slip ? '袋签' : ''),
          r.held ? 0 : 1,
          key,
          r,
        )
  visitBands(s, id, seat, (place, numbers, item) => {
    for (const n of numbers) {
      const alert = item.readings?.find((r) => r.n === n && r.held)
      scan(n, place + (alert ? '待复核' : ''), alert ? 0 : 1, undefined, alert)
    }
  })
  return seen
}
