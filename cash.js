// money remains the signed settlement balance for old saves. Only its
// positive part can be spent at stations that require cash up front.
export function money(cents) {
  return '¥' + (cents / 100).toFixed(2)
}
export function balance(cents) {
  return cents < 0 ? '欠款 ' + money(-cents) : '现金 ' + money(cents)
}
export function changeBalance(s, cents) {
  const before = Math.round(s.money * 100)
  const after = before + cents
  const previous = Math.max(0, -before),
    debt = Math.max(0, -after)
  if (previous || debt) {
    const credit = (s.ledger.credit ??= {
      opening: previous,
      drawn: 0,
      repaid: 0,
      peak: previous,
    })
    credit.drawn += Math.max(0, debt - previous)
    credit.repaid += Math.max(0, previous - debt)
    credit.peak = Math.max(credit.peak, debt)
  }
  s.money = after / 100
}
const perCup = 200
export function officePayment(s) {
  const order = s.book.queue.find((o) => o.admin && o.qty >= 5)
  if (!order) return
  const advance = s.ledger.advance
  if (advance?.id === order.id) {
    const pending = refundable(advance)
    const short = pending - Math.round(s.money * 100)
    return {
      title: '小叶已付 ' + money(advance.received),
      note:
        '待抵 ' +
        money(pending) +
        (short > 0 ? ' · 现在退会欠 ' + money(short) : ' · 未交部分超时退回'),
      risk: short > 0,
    }
  }
  if (order.left !== order.qty) return
  return {
    order,
    title: '小叶 · ' + order.qty + ' 杯可预收 ' + money(order.qty * perCup),
    note: '每杯先付 2 元，交杯抵扣，未交退回',
  }
}
export function takeAdvance(s, h, id) {
  if (s.hands[h]) return '空手收备料款'
  const payment = officePayment(s)
  if (!payment?.order) return payment?.note ?? '限小叶团单交第一杯前收款'
  const o = payment.order
  if (id !== o.id) return '团单已变，重新核对'
  const received = o.qty * perCup
  s.ledger.advance = {
    id: o.id,
    rate: perCup,
    received,
    applied: 0,
    refunded: 0,
  }
  changeBalance(s, received)
  return '预收 ' + money(received) + ' · 交付才算流水'
}
export function applyAdvance(s, o, refund = false) {
  const a = s.ledger.advance
  if (a?.id !== o.id) return 0
  if (refund) {
    const remaining = refundable(a)
    a.refunded += remaining
    changeBalance(s, -remaining)
    return 0
  }
  a.applied += a.rate
  return a.rate
}
export function cashNote(s) {
  const credit = s.ledger.credit
  const payment = officePayment(s)
  return [
    balance(Math.round(s.money * 100)),
    credit
      ? '今日赊欠 ' +
        money(credit.drawn) +
        ' · 已抵 ' +
        money(credit.repaid) +
        ' · 进账先还欠款'
      : '',
    payment ? [payment.title, payment.note].join(' · ') : '',
  ]
    .filter(Boolean)
    .join('\n')
}

// Only the unearned share is refundable. Applied and refunded portions
// have already moved through changeBalance and must never be counted twice.
export function refundable(a) {
  return a ? Math.max(0, a.received - a.applied - a.refunded) : 0
}
