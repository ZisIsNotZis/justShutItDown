// One line per disputed ticket, independent of the platform's rolling feed.
export function recordReturn(s, o, n, name, reason) {
  const l = s.ledger
  const log = (l.returnSlips ??= {
    partial: !!(l.errors || l.reputation?.退杯),
    tickets: {},
  })
  const t = (log.tickets[o.id + '-' + n] ??= {
    guest: o.guest,
    name,
    reasons: [],
  })
  const last = t.reasons.at(-1)
  if (last?.text === reason) last.times++
  else t.reasons.push({ text: reason, times: 1 })
}

export function resolveReturn(s, o, n, seconds, cancelled) {
  const t = s.ledger.returnSlips?.tickets[o.id + '-' + n]
  if (!t) return
  t.seconds = seconds
  t.cancelled = cancelled
}

function count(t) {
  return t.reasons.reduce((sum, r) => sum + r.times, 0)
}

export function returnQuote(l) {
  const log = l.returnSlips
  if (!log || log.partial) return
  for (const [key, t] of Object.entries(log.tickets)) {
    const n = count(t)
    if (n < 2 || t.cancelled || t.seconds == null) continue
    return (
      '#' +
      key +
      ' 退了 ' +
      n +
      ' 次。' +
      (t.reasons.length === 1
        ? '人家连退杯的理由都没换。'
        : '同一张签，你倒是做出了好几种喝法。') +
      '多等了 ' +
      t.seconds +
      ' 秒，总算喝上了。'
    )
  }
}

export function showReturns(log, add, line) {
  if (!log) return
  const entries = Object.entries(log.tickets)
  const attempts = entries.reduce((sum, [, t]) => sum + count(t), 0)
  const orders = new Set(entries.map(([k]) => k.split('-')[0])).size
  line(
    (log.partial ? '接档后' : '当班') + '退杯签',
    orders + ' 单 · ' + entries.length + ' 张签 · 退回 ' + attempts + ' 次',
    'dash',
  )
  for (const [key, t] of entries) {
    const status =
      t.seconds == null ? '待补' : t.cancelled ? '超时未补' : '已补交'
    line(
      '#' + key + ' ' + t.guest,
      status + (t.seconds == null ? '' : ' · ' + t.seconds + ' 秒'),
    )
    add(
      'small',
      t.name +
        ' · ' +
        t.reasons
          .map((r) => r.text + (r.times > 1 ? ' ×' + r.times : ''))
          .join(' → '),
    )
  }
  add('p', '秒数从首次退回算到补交或取消。同一单退多次只扣一次退杯口碑。')
}
