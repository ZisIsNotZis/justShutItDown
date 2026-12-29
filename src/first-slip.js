import { markOpening } from './opening-notes.js'
// Only successful handoffs reach this point. An advance or a bag on the
// counter isn't a sale yet. Use the same elapsed shop time across days.
export function countAtFirstSlip(s, guest, drink, count) {
  const l = s.ledger
  if (l.legacy || l.opened == null) return
  if (!s.served) markOpening(s, 'sale')
  const first = s.calls?.firstSlip
  if (!first) {
    if (!s.served)
      l.firstSlip = {
        day: s.day,
        at: s.time,
        opened: l.opened,
        guest,
        drink,
        count,
        resumed: s.repeat > 0,
      }
    return
  }
  if (s.day > first.day && s.time <= first.at + 1e-8)
    l.byFirstSlip = (l.byFirstSlip || 0) + count
}

export function saveFirstSlip(log, d) {
  if (d.firstSlip) log.firstSlip ??= d.firstSlip
  const first = log.firstSlip
  const count = d.byFirstSlip
  if (
    !first ||
    !count ||
    d.day <= first.day ||
    count <= (log.morningBest?.count ?? first.count) ||
    d.net <= 0 ||
    d.errors ||
    d.missed ||
    d.spilled ||
    d.reputation?.卫生
  )
    return
  const previous = log.morningBest
  const quote = previous
    ? '上回数到 ' +
      previous.count +
      ' 杯。今天数到 ' +
      count +
      ' 杯。你先忙，我给这张票背面添一行。'
    : '第 ' +
      first.day +
      ' 天，这会儿你刚递出去 ' +
      first.count +
      ' 杯。今天 ' +
      count +
      ' 杯。这张小票我得裱起来。'
  log.morningBest = { day: d.day, count, quote }
  d.morningQuote = quote
}

export function showFirstSlip(log, add, line) {
  const first = log.firstSlip
  if (!first) return
  const best = log.morningBest
  line(
    first.resumed ? '梁叔留的早班小票' : '梁叔留的首张小票',
    '第 ' + first.day + ' 天',
    'dash',
  )
  add(
    'small',
    first.guest +
      ' · ' +
      (first.count === 1 ? first.drink : '首批 ' + first.count + ' 杯') +
      ' · 从 07:00 起 ' +
      first.at.toFixed(1) +
      ' 秒',
  )
  if (!best) {
    add('small', '同一时刻比交付数，超过首笔才留名。')
  } else {
    line('同一时刻 · 第 ' + best.day + ' 天', best.count + ' 杯', 'plus')
    add('aside', '「' + best.quote + '」')
  }
  add('p', '留名条件 · 全天经营净现金为正，无退杯、取消、洒漏和卫生差评。')
}
