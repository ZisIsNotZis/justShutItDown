import { freeFilm, rollSize, rollPrice } from './film.js'
import { cupGap, cupPurchasePlan } from './cup-stock.js'
import { pendingRedPots, ticketGap } from './ticket-gap.js'
import { pumpCents } from './syrup.js'
import { fruitGap } from './staff-fruit.js'
import { pearlGap } from './staff-dry.js'
import { openTeaGap } from './staff-tea.js'
import { openMilkGap } from './milk-stock.js'
import { foldsNeeded } from './pickup.js'
import { bagPurchasePlan } from './bag-stock.js'
import { shortageReport } from './rack.js'
import { recipe } from './drinks.js'

// Use the quote frozen on the ticket, including after a menu change.
// Advances offset the till at handoff, never the sales value of a drink.
export function ticketPrice(order, line = order) {
  return recipe(line).price - (order.suggestion?.discount ?? 0)
}

// Only unfulfilled lines on accepted tickets. A mixed order may be
// delivered out of sequence, so never assume the last "left" lines.
export function ticketValue(queue, sold = {}) {
  const kinds = new Set(Object.keys(sold))
  let cups = 0,
    sales = 0,
    streetCups = 0,
    streetSales = 0
  function count(order, line, n) {
    const value = n * ticketPrice(order, line)
    cups += n
    sales += value
    if (!order.admin) {
      streetCups += n
      streetSales += value
      kinds.add(line.drink ?? 'melon')
    }
  }
  for (const o of queue) {
    if (!o.left) continue
    if (!o.items) count(o, o, o.left)
    else for (const item of o.items) if (!item.done) count(o, item, 1)
  }
  return { cups, sales, streetCups, streetSales, streetKinds: kinds.size }
}

// A scenario using the screen's pack/case plan, not an automatic purchase.
// Receipts already include withdrawn loose cups and every queued pump.
export function ticketSupplies(s) {
  if (!s.prepPage || !s.book.queue.length) return
  const cups = cupGap(s)
  const plan = cupPurchasePlan(cups)
  const pumps = ticketGap(s, s.book.queue, 'sugar', 0)
  const bags = bagPurchasePlan(s, foldsNeeded(s, true))
  let cost = plan.cents + pumps * pumpCents + bags.cents
  let materials
  if (s.rack) {
    const demand = {
      redPots: pendingRedPots(s),
      tea: openTeaGap(s, s.book.queue),
      milk: openMilkGap(s, s.book.queue),
      pearls: pearlGap(s),
      fruit: fruitGap(s, 'fruit'),
      lemon: fruitGap(s, 'lemon'),
      sugar: pumps,
    }
    const { quote } = shortageReport(s, demand, 0, s.day)
    const { sugar, total, ...prep } = quote.prep
    materials = {
      ...prep,
      purchases: quote.total,
      total: quote.total + total - sugar,
    }
    cost += materials.total
  }
  // Standard lids come with the cups. Film is an optional alternative,
  // never subtract it from the base case or charge prepaid rolls again.
  const supplies = { cups, plan, pumps, bags, materials, cost }
  if (s.shaker?.feed?.film) {
    const need = ticketGap(s, s.book.queue, 'coldSeal', 0)
    const stock = freeFilm(s)
    const rolls = Math.ceil(Math.max(0, need - stock) / rollSize)
    supplies.film = { need, stock, rolls, cents: rolls * rollPrice * 100 }
  }
  return supplies
}
