import assert from 'node:assert/strict'
import { crewMonth } from './sim/simulate-crew-month.mjs'
import { reopen } from './sim/simulate-crew-days.mjs'
import { rush } from './sim/simulate-crew.mjs'
import { cleanDown } from './sim/simulate-crew-close.mjs'
import { room } from '../src/coop.js'
import { act } from '../src/shop.js'
import { openingSchedule } from '../src/orders.js'
import { officeTake } from '../src/office.js'

function compare(seed, stagger) {
  const start = room(JSON.parse(seed))
  act(start, '装备料屏', 0)
  act(start, '回订单', 0)
  if (stagger) assert.match(act(start, '错峰取餐', 0), /已约错峰/)
  const { s, walk } = reopen(start, { restore: true })
  const booked = s.book.queue.filter((o) => o.pickupAt != null)
  const office = s.book.queue.find((o) => o.admin)
  const reviews = new Map()
  const observe = (state) => {
    const first = state.book.reviews[0]
    if (first?.day === state.day) reviews.set(first.id, first.wait)
  }
  rush({
    startState: s,
    walk,
    throughClose: true,
    cleanup: true,
    pace: [0.45, 0.45],
    observe,
  })
  observe(s)
  assert.equal(s.book.queue.length, 0)
  const next = cleanDown(s, { restore: true }).s
  return {
    day: s.day,
    stagger,
    served: s.served,
    missed: s.ledger.missed,
    errors: s.ledger.errors,
    officeLeft: office?.left,
    net: next.history[0].net,
    groups: booked.map((o) => ({
      guest: o.guest,
      qty: o.qty,
      left: o.left,
      pickup: Math.round(o.pickupAt - s.ledger.opened),
      wait: reviews.get(o.id),
    })),
  }
}
export function cohort() {
  const mornings = new Map()
  crewMonth(
    () => {},
    (s) => {
      if (s.day > 36 || s.phase !== 'prep' || mornings.has(s.day)) return
      mornings.set(s.day, JSON.stringify(s))
    },
  )
  return [...mornings.values()].filter((seed) => {
    const s = JSON.parse(seed)
    return openingSchedule(s, officeTake(s) ? 1 : 0).some(
      (o) => o.later > o.regular,
    )
  })
}
if (import.meta.main) {
  const rows = []
  for (const seed of cohort())
    for (const stagger of [false, true]) rows.push(compare(seed, stagger))
  console.log(JSON.stringify(rows, null, 2))
}
