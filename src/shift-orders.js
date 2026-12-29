import { waitDeadline } from './wait-deadline.js'

// Never reorder the ticket queue. A future reservation may have a later
// cancellation but less time before it earns a slow-service review.
export function shiftOrders(s) {
  const orders = s.book.queue
  if (!orders.length || s.phase === 'closed') return ''
  const total = orders.reduce((n, o) => n + o.left, 0)
  const cancel = orders.reduce((a, b) => (a.due <= b.due ? a : b))
  const waiting = orders.filter((o) => s.time > waitDeadline(o))
  const upcoming = orders.filter((o) => s.time <= waitDeadline(o))
  const parts = [orders.length + ' 单待交 ' + total + ' 杯']
  if (waiting.length) parts.push(waiting.length + ' 单已久等')
  if (upcoming.length) {
    const next = upcoming.reduce((a, b) =>
      waitDeadline(a) <= waitDeadline(b) ? a : b,
    )
    parts.push(
      '#' +
        next.id +
        ' 距久等 ' +
        Math.floor(waitDeadline(next) - s.time) +
        ' 秒',
    )
  }
  parts.push(
    '#' +
      cancel.id +
      ' 余 ' +
      cancel.left +
      ' 杯，距撤单 ' +
      Math.max(0, Math.ceil(cancel.due - s.time)) +
      ' 秒',
  )
  return parts.join('　·　')
}
