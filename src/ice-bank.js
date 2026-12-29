import { buyEquipment, post } from './day.js'

import {
  bankPrice,
  capacity,
  bankSize,
  cycle,
  overnightStock,
  nightCharge,
} from './ice-limits.js'

export function bankHint(s) {
  if (s.iceBank == null)
    return (
      '扩容仓 ¥' + bankPrice + ' · 多存一桶，仍每 30 秒出 6 份 · 多制每份 ¥0.01'
    )
  const m = s.ice
  const extra = Math.max(0, m.reserve - capacity)
  return (
    '上仓 ' +
    extra +
    '/12 · ' +
    (s.iceBank
      ? (extra < bankSize ? Math.ceil(m.remaining) + ' 秒后出冰' : '已满') +
        ' · 今晚补满 ¥' +
        (nightCharge(s) / 100).toFixed(2) +
        '，点此停蓄'
      : '已停蓄 · 余冰照取，点此恢复') +
    ' · 下方照常提桶'
  )
}
export function switchBank(s, h) {
  if (s.hands[h]) return '空手点扩容仓'
  if (s.iceBank == null) {
    if (s.money < bankPrice) return '扩容仓需要 ¥' + bankPrice
    buyEquipment(s, '扩容仓', bankPrice * 100)
    s.iceBank = true
  } else s.iceBank = !s.iceBank
  if (!s.iceBank && s.ice.reserve >= capacity) s.ice.remaining = cycle
  return bankHint(s)
}
// The original cabinet is included in rent. Only actual extra production
// is metered. Returned ice, night carry and time at capacity cost nothing.
export function meterBank(s, before, after) {
  const n = after - Math.max(before, capacity)
  if (n <= 0) return
  s.ledger.bankIce = (s.ledger.bankIce ?? 0) + n
  post(s, '扩容制冰水电', -n)
}
export function overnightIce(s) {
  const before = s.ice.reserve
  const after = overnightStock(s)
  s.ledger.iceNight = { before, made: after - before, after }
  meterBank(s, before, after)
}
