import { reservedReceiver } from './mix-receiver.js'
import { itemFor, recipe, canTopUp } from './drinks.js'
import { cupExpired } from './freshness.js'

// The physical cup can stay on its pad while a sticker or order changes.
// Both hands compare the printed options with the same outstanding line.
// Never include live amounts in the key: the other hand can add ice or milk.
export function sweepTicket(s, c, at = s.time) {
  const l = c?.label
  if (!l || l.void || c.lid || c.tainted || c.stale || cupExpired(s, c, at))
    return
  const order = s.book.queue.find((o) => o.id === l.id)
  const line = order && itemFor(order, l.n)
  if (
    !line ||
    line.done ||
    !recipe(l) ||
    l.drink !== line.drink ||
    !!line.ice !== !!l.ice ||
    (line.sugar ?? 0) !== (l.sugar ?? 0) ||
    !!line.extraPearls !== !!l.extraPearls
  )
    return
  return [
    l.id,
    l.n,
    l.drink,
    +!!l.ice,
    l.sugar ?? 0,
    +!!l.extraPearls,
    +!!l.remake,
  ].join('/')
}

export function baseTicket(s, c) {
  const key = sweepTicket(s, c)
  if (key && !reservedReceiver(s, c)) return key
}

export function fruitTicket(s, c) {
  const ticket = baseTicket(s, c)
  if (ticket && !c.fruit && recipe(c.label).fruit && canTopUp(c, c.label))
    return ticket
}
