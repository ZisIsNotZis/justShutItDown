import { weightText } from './bag-scale.js'
import { ticketLocations } from './order-finder.js'
import { itemFor } from './drinks.js'
import { missingStraws } from './straws.js'
import { needsSeal } from './bag-seal.js'
import { bagTarget, schedule } from './pickup.js'

// Use exactly the readers available to Tab. A missed scan is not evidence
// that a cup hasn't been started, or that an employee made a mistake.
function snapshot(s, o, seat = 0) {
  if (!s.rushPrinter && !s.jug?.scales && !s.bagScale) return
  const places = {}
  const checks = new Set()
  const notes = []
  let found = 0
  for (const [n, { place, bay, reading }] of ticketLocations(s, o.id, seat)) {
    const line = itemFor(o, n)
    if (!line || line.done) continue
    found++
    places[place] = (places[place] ?? 0) + 1
    if (bay) checks.add(bay)
    if (reading?.held) notes.push((bay ?? place) + weightText(reading))
  }
  // Legacy orders sometimes lack individual handoff numbers.
  if (found > o.left) return
  if (found < o.left) places.未读到 = o.left - found
  const jobs = checks.size ? schedule(s) : []
  for (const key of checks) {
    const bag = s.bays[key]
    const straws = missingStraws(o, bag)
    const job = jobs.find((j) => j.key === key && j.order === o)
    const note = bag.problem
      ? '有退回提示'
      : bag.readings?.some((r) => r.held)
        ? ''
        : bag.cups.length < bagTarget(o)
          ? '未装齐'
          : straws
            ? '缺' + straws + '支吸管'
            : needsSeal(o, bag)
              ? '未封袋'
              : job?.at >= o.due
                ? '核袋赶不上'
                : ''
    if (note) notes.push(key + note)
  }
  return { id: o.id, guest: o.guest, left: o.left, places, notes }
}
function counts(places) {
  return Object.entries(places)
    .map(([p, n]) => p + ' ' + n)
    .join('、')
}
export function nearDeadline(s, focus, seat = 0) {
  const queue = s.book.queue
  const chosen = focus != null && queue.find((o) => o.id === focus)
  const o =
    chosen && chosen.due - s.time <= 45
      ? chosen
      : queue.reduce(
          (best, order) => (!best || order.due < best.due ? order : best),
          null,
        )
  if (!o || o.due - s.time > 45) return ''
  const shot = snapshot(s, o, seat)
  if (!shot) return ''
  return [
    '#' + o.id + ' 距撤单 ' + Math.max(0, Math.ceil(o.due - s.time)) + ' 秒',
    counts(shot.places),
    ...shot.notes,
    ...(Object.keys(shot.places).some((p) => p.endsWith('待复核'))
      ? ['橙盖单抽复查']
      : []),
  ].join(' · ')
}
export function recordDeadline(s, o) {
  // Till receipts survive the void. They establish handoffs, never
  // whether a cup was physically ready or which operator delayed it.
  if (o.qty > 1) {
    const paid = o.qty - o.left
    const recent = (s.ledger.lostGroups ??= [])
    recent.unshift({
      id: o.id,
      guest: o.guest,
      qty: o.qty,
      paid,
      seconds: Math.round(o.due - o.start),
      ...(o.firstPaidAt != null && { tail: Math.round(o.due - o.firstPaidAt) }),
      ...(o.salesAtEntry != null && {
        other: s.served - o.salesAtEntry - paid,
      }),
      ...(o.flexSeconds && { flex: o.flexSeconds }),
      ...(o.stagger && { later: o.stagger }),
    })
    if (recent.length > 3) recent.pop()
  }
  const shot = snapshot(s, o)
  if (!shot) return
  const log = (s.ledger.deadlineReadings ??= {
    total: 0,
    places: {},
    recent: [],
  })
  log.total += o.left
  for (const [place, n] of Object.entries(shot.places))
    log.places[place] = (log.places[place] ?? 0) + n
  log.recent.unshift(shot)
  if (log.recent.length > 3) log.recent.pop()
}
export function showDeadlines(d, add, line) {
  for (const r of d.lostGroups ?? []) {
    const text = [
      '#' +
        r.id +
        ' ' +
        r.guest +
        ' · 撤单时交了 ' +
        r.paid +
        '/' +
        r.qty +
        ' 杯',
      '时限 ' + r.seconds + ' 秒',
    ]
    if (r.tail != null) text.push('首批交完只剩 ' + r.tail + ' 秒')
    if (r.other != null) text.push('接单后另交 ' + r.other + ' 杯')
    if (r.later) text.push('已错峰 ' + r.later + ' 秒')
    else if (r.flex)
      text.push('当时可晚取 ' + r.flex + ' 秒，下次开门前看备料屏「约错峰」')
    add('small', text.join(' · '))
  }
  const log = d.deadlineReadings
  if (!log) return
  line('撤单前读数', log.total + ' 杯 · ' + counts(log.places))
  for (const r of log.recent)
    add(
      'small',
      [
        '#' + r.id + ' ' + r.guest + ' 余 ' + r.left + ' 杯',
        counts(r.places),
        ...r.notes,
      ].join(' · '),
    )
  add(
    'small',
    '仅统计已装设备覆盖时段，列最近三单。手环未接急印时看不到手中签。普通垫和整袋放回的杯子也可能未读到。',
  )
}
