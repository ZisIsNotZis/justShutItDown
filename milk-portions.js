import { volume, warmth, recipe } from './drinks.js'
import { allHands } from './hands.js'

export const milkDose = 130

// Only unassigned cups can serve another ticket. Never pool two remnants
// on paper: each carries its own deadline and needs a physical pour.
function pureMilk(s, c) {
  if (
    !c?.milk ||
    c.tool ||
    c.lid ||
    c.dose ||
    c.nextDose ||
    c.tainted ||
    c.stale ||
    c.shakes ||
    c.blended ||
    !(c.until > s.time) ||
    warmth(c, s.time) ||
    volume(c) !== c.milk
  )
    return 0
  return c.milk
}

export function looseMilk(s, c) {
  return c?.label ? 0 : pureMilk(s, c)
}

// Match the two physical ends of one interrupted pour, including after
// a handoff or a save. A full dose left in the source is counted separately.
export function splitMilkPairs(s) {
  const sources = new Map()
  const receivers = []
  for (const c of [...allHands(s), ...s.slots]) {
    if (!c?.milkSplit || !looseMilk(s, c)) continue
    if (c.milkSplit > 0) sources.set(c.milkSplit, c)
    else receivers.push(c)
  }
  const pairs = []
  for (const to of receivers) {
    const from = sources.get(-to.milkSplit)
    if (from && from.milk % milkDose + to.milk === milkDose) {
      pairs.push({ from, to, until: Math.min(from.until, to.until) })
      sources.delete(-to.milkSplit)
    }
  }
  return pairs.sort((a, b) => a.until - b.until)
}

// A paused pour has a matching remainder in the source. Do not issue a
// new purchase while both halves still reach the same handoff.
export function addMilkCups(s, lots, tickets = false) {
  const tails = []
  const paired = new Set()
  for (const { from, to, until } of splitMilkPairs(s)) {
    lots.push({ amount: milkDose, until })
    paired.add(from)
    paired.add(to)
  }
  for (const c of [...allHands(s), ...s.slots]) {
    const ml = pureMilk(s, c)
    if (!ml) continue
    let available = ml
    if (c.label) {
      if (
        !tickets ||
        c.label.void ||
        !recipe(c.label)?.milk ||
        !s.book.queue.some((o) => o.id === c.label.id)
      )
        continue
      available -= milkDose
    }
    if (available <= 0) continue
    const amount = Math.floor(available / milkDose) * milkDose
    if (amount) lots.push({ amount, until: c.until })
    if (available > amount && !paired.has(c))
      tails.push({
        amount: available - amount,
        until: c.until,
        signed: !!c.label,
        split: c.milkSplit,
      })
  }
  for (const t of tails) {
    if (!t.signed) continue
    const peer = tails.find(
      (x) => !x.signed && x.amount + t.amount === milkDose &&
        (t.split ? t.split === -x.split : !x.split),
    )
    if (!peer) continue
    lots.push({ amount: milkDose, until: Math.min(t.until, peer.until) })
    peer.amount = 0
  }
  // Only credit tails to an actual matching cup, never to unopened stock.
  return tails.filter((t) => !t.signed && t.amount)
}
