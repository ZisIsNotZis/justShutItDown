import { money } from './cash.js'

// Carry one prefix per receipt. The oldest visible receipt can then roll
// off without changing the numbers on any of the remaining thirty.
function valid(a, day) {
  return (
    a &&
    a.day === day &&
    Number.isSafeInteger(a.from) &&
    a.from > 0 &&
    a.from <= day &&
    (a.since != null) === (a.cost > 0 && a.net >= a.cost) &&
    Number.isSafeInteger(a.net) &&
    Number.isSafeInteger(a.cost) &&
    a.cost >= 0 &&
    (a.since == null ||
      (Number.isSafeInteger(a.since) &&
        a.from <= a.since &&
        a.since <= day &&
        a.net >= a.cost &&
        a.cost > 0))
  )
}
function append(prev, d) {
  if (
    d.legacy ||
    !Number.isSafeInteger(d.net) ||
    !d.flows ||
    !Number.isSafeInteger(d.flows.设备 ?? 0) ||
    !Number.isSafeInteger(d.day) ||
    d.day < 1
  )
    return
  const cost = (prev?.cost ?? 0) - (d.flows.设备 ?? 0)
  const net = (prev?.net ?? 0) + d.net
  const a = { day: d.day, from: prev?.from ?? d.day, net, cost }
  if (cost && net >= cost) a.since = prev?.since ?? d.day
  return valid(a, d.day) ? a : undefined
}

export function shopReturn(d, older) {
  if (d.legacy) return
  if (valid(d.shopReturn, d.day)) return d.shopReturn
  // Older saves have no prefix. Only trust consecutive, reconciled days.
  const pending = []
  let prev,
    newer = d
  for (const r of older) {
    if (
      r.day !== newer.day - 1 ||
      r.legacy ||
      !r.flows ||
      r.closing !== newer.opening ||
      !Number.isSafeInteger(r.closing) ||
      r.opening + r.net + (r.flows.设备 ?? 0) + (r.flows.赌约奖金 ?? 0) !==
        r.closing
    )
      break
    if (valid(r.shopReturn, r.day)) {
      prev = r.shopReturn
      break
    }
    pending.push(r)
    newer = r
  }
  for (const r of pending.reverse()) prev = append(prev, r)
  return append(prev, d)
}

export function showReturn(a, add, line, live = false) {
  if (!a) return
  if (!a.cost) {
    if (a.from > 1)
      add(
        'small',
        '第 ' +
          a.from +
          ' 天前账不全，此后未购机，无法核算开店以来的设备支出。',
      )
    return
  }
  const rest = a.net - a.cost
  add(
    'small',
    (a.from === 1 ? '开店以来' : '仅从第 ' + a.from + ' 天起，之前账不全') +
      (live ? ' · 含当班预估' : '') +
      ' · 不算本金和赌约奖金',
  )
  line('累计经营净现金', money(a.net))
  line('累计购机支出', money(a.cost))
  line(
    rest < 0 ? '经营款缺口' : '扣购机款后结余',
    money(Math.abs(rest)),
    'dash total',
  )
  const note =
    rest < 0
      ? '梁叔说「机器搬进店了，卖茶的钱还没挣够。」'
      : live && a.since === a.day
        ? '按现在收班，今天够了。'
        : '从第 ' + a.since + ' 天起，每次收班都够付。'
  add('small', note + ' 这是整店现金账，没算单台设备多赚了多少。')
}
