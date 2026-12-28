import { nightCharge } from './ice-limits.js'
import { waterBill } from './boiler.js'
// A post-bet stress test. Keep all outgoings, even those for office orders.
// Only confirmed handoffs count. Old shifts without these records cannot qualify.
export const streetGoal =
  '连续两天只算街坊买茶（不计小叶、卖纸板），每天至少 5 杯、3 款，扣全店支出含设备后有结余。全店零退杯、零取消，脏手不碰杯口，零卫生差评。'
export function streetSale(ledger, line, price) {
  const log = ledger.street
  if (!log) return
  const key = line.drink ?? 'melon'
  log.byDrink[key] = (log.byDrink[key] ?? 0) + 1
  log.sales += price
}
export function streetGap(cups, kinds, left) {
  if (cups < 5) return '街坊还差 ' + (5 - cups) + ' 杯'
  if (kinds < 3) return '还差 ' + (3 - kinds) + ' 款'
  return left <= 0 ? '扣完支出没剩钱' : ''
}
export function streetResult(s, rent) {
  const l = s.ledger
  if (!l.street || l.legacy || s.calls.plaque) return
  const { byDrink, sales, touches } = l.street
  const cups = Object.values(byDrink).reduce((a, b) => a + b, 0)
  const kinds = Object.keys(byDrink).length
  const left = Object.values(l.flows).reduce(
    (n, sum) => n + Math.min(0, sum),
    sales - rent - nightCharge(s) - (l.flows.烧水费 == null ? waterBill(s) : 0),
  )
  const previous = s.history[0]?.visit
  const prior = previous?.passed && previous.day === s.day - 1 ? previous : null
  const failed = touches
    ? '脏手碰过杯口'
    : l.reputation?.卫生
      ? '顾客看见了果蝇'
      : l.errors
        ? '有退杯'
        : l.missed
          ? '有超时取消'
          : ''
  const reason = failed || streetGap(cups, kinds, left)
  return {
    failed,
    prior: !!prior,
    day: s.day,
    cups,
    kinds,
    sales,
    left,
    reason,
    passed: !reason,
    streak: reason ? 0 : prior ? 2 : 1,
  }
}
export function closeVisit(s, report) {
  const v = streetResult(s, 0)
  if (!v) return
  report.visit = v
  if (v.streak === 2) {
    const first = s.history[0].visit
    report.plaque = { first, last: v }
    report.quote =
      '这两天，街坊自己掏钱买了 ' +
      (first.cups + v.cups) +
      ' 杯。上回劝你关店的嘴，今天给你吆喝。匾我写，钉子你出。'
  } else if (v.passed)
    report.quote =
      '小叶那份我一分没算，你还剩 ' +
      (v.left / 100).toFixed(2) +
      ' 块。明天我再来。'
  else if (s.ledger.street.touches)
    report.quote = '手刚弄脏，你就去拿杯口。杯子倒了能重做，手先洗。'
  else if (
    v.cups >= 5 &&
    v.kinds >= 3 &&
    v.left <= 0 &&
    !report.errors &&
    !report.missed &&
    s.ledger.flows.设备
  )
    report.quote =
      '设备今天花了 ' +
      (-s.ledger.flows.设备 / 100).toFixed(2) +
      ' 块。光靠街坊，今天没挣回来。'
}
