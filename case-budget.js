import { nightCharge } from './ice-limits.js'
import { waterBill } from './boiler.js'
import { rent } from './day.js'
import { money, refundable } from './cash.js'

export function settlementReserve(s) {
  return refundable(s.ledger.advance) + rent + waterBill(s) + nightCharge(s)
}
export function caseBalance(s) {
  return Math.round(s.money * 100) - (s.protectCases ? settlementReserve(s) : 0)
}
export function caseHint(s) {
  return s.protectCases
    ? '杯袋、瓜、奶和干珠代订先留 ' +
        money(settlementReserve(s)) +
        ' · 可用 ' +
        money(Math.max(0, caseBalance(s))) +
        ' · Shift 右键取消'
    : 'Shift 左键让杯袋、瓜、奶和干珠代订先留退款、房租和烧水费'
}
export function casePolicy(s, on) {
  s.protectCases = on
  return on ? caseHint(s) : '杯袋、瓜、奶和干珠代订按现有现金付款，不再预留'
}
export function showCaseOrders(log, add) {
  if (!log) return
  const lines = []
  if (log.mini) add('small', '小禾订小瓜 ' + money(log.mini) + '（已计入订小瓜）')
  if (log.melons) add('small', '小禾订瓜 ' + money(log.melons) + '（已计入订瓜）')
  if (log.milk)
    add('small', '小禾订奶 ' + money(log.milk) + '（已计入鲜奶进货）')
  if (log.dry) add('small', '小禾订干珠 ' + money(log.dry) + '（已计入订干珠）')
  if (!log.cups && !log.bags) return
  if (log.cups) lines.push('小禾订杯 ' + money(log.cups))
  if (log.bags) lines.push('阿满订袋 ' + money(log.bags))
  add('small', lines.join(' · ') + '（已计入杯材或打包袋）')
}
