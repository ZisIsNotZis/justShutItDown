import { stockChange } from './stock-value.js'
import { money } from './cash.js'

// Shop time advances only with at least one active player. One extra
// person-second accrues during each second with both seats active.
export const shopHour = 120
export function labor(days) {
  let elapsed = 0,
    paired = 0,
    net = 0,
    cups = 0
  for (const d of days) {
    if (
      d.legacy ||
      !Number.isFinite(d.pairedTime) ||
      !Number.isFinite(d.closed) ||
      d.pairedTime < 0 ||
      d.pairedTime > d.closed + 1e-6
    )
      return
    elapsed += d.closed
    paired += d.pairedTime
    net += d.net
    cups += d.cups
  }
  const hours = (elapsed + paired) / shopHour
  return {
    elapsed,
    paired,
    hours,
    ...(hours >= 1 - 1e-9
      ? { cash: Math.round(net / hours), rate: cups / hours }
      : {}),
  }
}

export function afterStock(days, stats = labor(days)) {
  const change = stockChange(days)
  if (
    change == null ||
    !stats ||
    days.some((d) => !Number.isSafeInteger(d.net))
  )
    return
  const total = days.reduce((n, d) => n + d.net, change)
  const cups = days.reduce((n, d) => n + d.cups, 0)
  return {
    total,
    perHour: stats.cash == null ? undefined : Math.round(total / stats.hours),
    perCup: cups > 0 ? Math.round(total / cups) : undefined,
  }
}

function duration(t) {
  const m = Math.floor(t / (shopHour / 60) + 1e-8)
  if (!m && t > 0) return '不足1分'
  return (m >= 60 ? Math.floor(m / 60) + '时' : '') + (m % 60) + '分'
}
export function laborLines(days, add, line, previous) {
  const stats = labor(days)
  if (!stats) return add('small', '旧账缺上工记录，未折算玩家工时')
  const { elapsed, paired, rate, cash, hours } = stats
  line(
    '在店 / 其中双人同时上工',
    duration(elapsed) + ' / ' + duration(paired),
    'dash',
  )
  const earned = afterStock(days, stats)
  if (earned?.perCup != null) line('按耗用每杯结余', money(earned.perCup))
  if (cash == null) return add('small', '玩家合计不足一人时，暂不折算')
  line('玩家合计 ' + hours.toFixed(2) + ' 人时', rate.toFixed(1) + ' 杯 / 人时')
  line('每人时经营净现金', money(cash))
  if (earned) line('按耗用每人时结余', money(earned.perHour))
  if (previous) {
    const prior = labor(previous)
    if (prior?.cash != null) line('前七天每人时', money(prior.cash))
    const before = afterStock(previous, prior)
    if (earned && before?.perHour != null)
      line('前七天按耗用每人时', money(before.perHour))
  }
  add(
    'small',
    '从早七点起，双人同时在店按两份算。店员工资已扣，未扣玩家工钱和折旧。' +
      (earned ? '按耗用把未用的包装和原料留到出库时扣，含报废。' : ''),
  )
}
